const express = require('express');
const router = express.Router();
const Loan = require('../models/Loan');
const Book = require('../models/Book');
const User = require('../models/User');
const Reservation = require('../models/Reservation');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const { protect, authorize } = require('../middleware/auth');
const fs = require('fs');
const path = require('path');

const settingsFilePath = path.join(__dirname, '..', 'config', 'settings.json');

// Helper: Read active configuration settings
const getSettings = () => {
  const defaults = {
    maxActiveLoans: 5,
    fineRatePerDay: 1.0,
    isLoanLimitEnforced: true
  };
  try {
    if (fs.existsSync(settingsFilePath)) {
      const raw = fs.readFileSync(settingsFilePath);
      return { ...defaults, ...JSON.parse(raw) };
    }
  } catch (err) {
    console.error('Error reading settings in loans routes:', err);
  }
  return defaults;
};

// @desc    Get all loans (transactions)
// @route   GET /api/loans
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    let query = {};

    // Members can only see their own transactions, Admin/Librarian can see all
    if (req.user.role === 'member') {
      query.userId = req.user._id;
    }

    const loans = await Loan.find(query)
      .populate('bookId', 'title author isbn coverUrl')
      .populate('userId', 'name email phone')
      .sort({ issueDate: -1 });

    res.json({ success: true, count: loans.length, loans });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error retrieving transactions' });
  }
});

// @desc    Issue a book loan to a member
// @route   POST /api/loans/issue
// @access  Private (Admin / Librarian)
router.post('/issue', protect, authorize('admin', 'librarian'), async (req, res) => {
  try {
    const { bookId, memberId, dueDate, simulatedDate } = req.body;

    if (!bookId || !memberId || !dueDate) {
      return res.status(400).json({ success: false, message: 'Please provide book, member, and due date' });
    }

    // Check if book exists and has stock
    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    if (book.availableCopies <= 0) {
      return res.status(400).json({ success: false, message: 'Book is currently out of stock' });
    }

    // Check if member exists
    const member = await User.findById(memberId);
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    if (member.status === 'blocked') {
      return res.status(400).json({ success: false, message: 'Cannot issue book to a blocked member' });
    }

    // Check active loan limit for this user (e.g. max 5 active loans)
    const activeLoansCount = await Loan.countDocuments({
      userId: memberId,
      status: { $in: ['issued', 'overdue'] }
    });

    const systemSettings = getSettings();
    const enforceLimit = systemSettings.isLoanLimitEnforced !== false;
    const maxActive = systemSettings.maxActiveLoans || 5;

    if (enforceLimit && activeLoansCount >= maxActive) {
      return res.status(400).json({
        success: false,
        message: `Member has reached their limit of ${maxActive} active book loans (current active: ${activeLoansCount}).`
      });
    }

    // Deduct stock
    book.availableCopies -= 1;
    await book.save();

    // Use simulated date if provided, otherwise default to now
    const issueDate = simulatedDate ? new Date(simulatedDate) : new Date();

    // Create loan record
    const loan = await Loan.create({
      bookId,
      userId: memberId,
      issueDate,
      dueDate: new Date(dueDate),
      status: 'issued'
    });

    // Mark matching active/pending reservation as completed
    await Reservation.findOneAndUpdate(
      { userId: memberId, bookId, status: { $in: ['pending', 'active'] } },
      { status: 'completed' }
    );

    // Notify user
    await Notification.create({
      userId: memberId,
      subject: `📖 Book Issued: ${book.title}`,
      message: `The book "${book.title}" (ISBN: ${book.isbn}) has been issued to you. Due return date is ${new Date(dueDate).toDateString()}.`
    });

    // Write to audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'LOAN_ISSUE',
      details: `Issued book "${book.title}" (ISBN: ${book.isbn}) to member "${member.name}" (ID: ${member._id})`
    });

    res.status(201).json({ success: true, loan });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error issuing book' });
  }
});

// @desc    Process returning an issued book
// @route   POST /api/loans/return
// @access  Private (Admin / Librarian)
router.post('/return', protect, async (req, res) => {
  try {
    const { loanId, simulatedDate } = req.body;

    if (!loanId) {
      return res.status(400).json({ success: false, message: 'Please provide a loan ID' });
    }

    const loan = await Loan.findById(loanId).populate('bookId').populate('userId');
    if (!loan) {
      return res.status(404).json({ success: false, message: 'Loan transaction not found' });
    }

    // Members can only return their own books
    if (req.user.role === 'member' && loan.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to return this book' });
    }

    if (loan.status === 'returned') {
      return res.status(400).json({ success: false, message: 'Book copy has already been returned' });
    }

    const returnDate = simulatedDate ? new Date(simulatedDate) : new Date();
    const dueDate = new Date(loan.dueDate);

    let fine = 0;
    let fineStatus = 'none';

    // Calculate fine: based on settings fineRatePerDay
    const systemSettings = getSettings();
    const fineRate = systemSettings.fineRatePerDay !== undefined ? systemSettings.fineRatePerDay : 1.0;

    if (returnDate > dueDate) {
      const diffTime = Math.abs(returnDate - dueDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays > 0) {
        fine = diffDays * fineRate;
        fineStatus = 'unpaid';
      }
    }

    // Update loan record
    loan.returnDate = returnDate;
    loan.fineAmount = fine;
    loan.fineStatus = fineStatus;
    loan.status = 'returned';
    await loan.save();

    // Increment book available copies
    const book = loan.bookId;
    book.availableCopies += 1;
    await book.save();

    // Write to user notification
    let notificationMsg = `The book "${book.title}" (ISBN: ${book.isbn}) has been marked as returned.`;
    if (fine > 0) {
      notificationMsg += ` An overdue fine of $${fine.toFixed(2)} has been charged to your account.`;
    }
    await Notification.create({
      userId: loan.userId._id,
      subject: `🔄 Book Returned: ${book.title}`,
      message: notificationMsg
    });

    // Write to audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'LOAN_RETURN',
      details: `Returned book "${book.title}" from member "${loan.userId.name}". Overdue fine: $${fine.toFixed(2)}`
    });

    // Check hold queues for this book and trigger reservation updates
    const nextReservation = await Reservation.findOne({
      bookId: book._id,
      status: 'pending'
    }).sort({ reservationDate: 1 });

    if (nextReservation) {
      // Set reservation status to 'active'
      nextReservation.status = 'active';
      await nextReservation.save();

      // Notify the reserving user
      await Notification.create({
        userId: nextReservation.userId,
        subject: `⏳ Hold Queue: Book Available!`,
        message: `The book "${book.title}" you reserved is now available in stock. Please visit the library to collect it.`
      });
    }

    res.json({ success: true, loan, fineAmount: fine });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error processing return' });
  }
});

// @desc    Pay/clear overdue fine
// @route   POST /api/loans/pay-fine
// @access  Private
router.post('/pay-fine', protect, async (req, res) => {
  try {
    const { loanId, paymentAmount } = req.body;

    if (!loanId || !paymentAmount) {
      return res.status(400).json({ success: false, message: 'Please provide loan ID and payment amount' });
    }

    const loan = await Loan.findById(loanId).populate('bookId').populate('userId');
    if (!loan) {
      return res.status(404).json({ success: false, message: 'Loan transaction not found' });
    }

    if (loan.fineAmount <= 0 || loan.fineStatus === 'paid') {
      return res.status(400).json({ success: false, message: 'No pending fines on this loan record' });
    }

    // Mark as paid
    loan.fineStatus = 'paid';
    await loan.save();

    // Create confirmation notification
    await Notification.create({
      userId: loan.userId._id,
      subject: `💰 Fine Cleared: ${loan.bookId.title}`,
      message: `The fine of $${loan.fineAmount.toFixed(2)} for returning "${loan.bookId.title}" late has been successfully paid.`
    });

    // Audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'LOAN_FINE_PAY',
      details: `Cleared fine of $${loan.fineAmount.toFixed(2)} for member "${loan.userId.name}" (Loan ID: ${loan._id})`
    });

    res.json({ success: true, loan });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error processing fine payment' });
  }
});

// @desc    Delete a loan transaction
// @route   DELETE /api/loans/:id
// @access  Private (Admin / Librarian)
router.delete('/:id', protect, authorize('admin', 'librarian'), async (req, res) => {
  try {
    const loan = await Loan.findById(req.params.id);
    if (!loan) {
      return res.status(404).json({ success: false, message: 'Loan transaction not found' });
    }

    // If the loan is not in 'returned' status (i.e. 'issued' or 'overdue'), restore book stock
    if (loan.status !== 'returned') {
      const book = await Book.findById(loan.bookId);
      if (book) {
        book.availableCopies = Math.min(book.quantity, book.availableCopies + 1);
        await book.save();
      }
    }

    await Loan.findByIdAndDelete(req.params.id);

    // Write to audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'LOAN_DELETE',
      details: `Deleted loan transaction record with ID: ${req.params.id}`
    });

    res.json({ success: true, message: 'Loan transaction deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error deleting loan transaction' });
  }
});

module.exports = router;

