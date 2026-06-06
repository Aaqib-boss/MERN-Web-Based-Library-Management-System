const express = require('express');
const router = express.Router();
const Reservation = require('../models/Reservation');
const Book = require('../models/Book');
const Loan = require('../models/Loan');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

// @desc    Get all reservations (holds queue)
// @route   GET /api/reservations
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    let query = {};

    // Members see their own, Admin/Librarian see all
    if (req.user.role === 'member') {
      query.userId = req.user._id;
    }

    const reservations = await Reservation.find(query)
      .populate('bookId', 'title author isbn coverUrl')
      .populate('userId', 'name email phone')
      .sort({ reservationDate: -1 });

    res.json({ success: true, count: reservations.length, reservations });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error fetching reservations' });
  }
});

// @desc    Place a book hold reservation
// @route   POST /api/reservations/reserve
// @access  Private
router.post('/reserve', protect, async (req, res) => {
  try {
    const { bookId } = req.body;

    if (!bookId) {
      return res.status(400).json({ success: false, message: 'Please provide a book ID' });
    }

    // Verify book exists
    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    // Check duplicate reservation
    // (Bypassed stock availability error to allow members requesting in-stock books)

    // Check if user already has an active loan of this book
    const activeLoan = await Loan.findOne({
      userId: req.user._id,
      bookId: bookId,
      status: { $in: ['issued', 'overdue'] }
    });

    if (activeLoan) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active loan copy of this book. You cannot reserve another.'
      });
    }

    // Check duplicate reservation
    const activeReservation = await Reservation.findOne({
      userId: req.user._id,
      bookId: bookId,
      status: { $in: ['pending', 'active'] }
    });

    if (activeReservation) {
      return res.status(400).json({
        success: false,
        message: 'You already have a pending or active reservation hold on this book'
      });
    }

    const reservation = await Reservation.create({
      bookId,
      userId: req.user._id,
      status: 'pending'
    });

    // Notify user
    await Notification.create({
      userId: req.user._id,
      subject: book.availableCopies > 0 ? `📚 Book Requested: ${book.title}` : `⏳ Hold Placed: ${book.title}`,
      message: book.availableCopies > 0
        ? `You have requested to borrow "${book.title}" (ISBN: ${book.isbn}). The librarian will review and process your request shortly.`
        : `You have successfully joined the hold queue for the book "${book.title}" (ISBN: ${book.isbn}). We will notify you once a copy is returned.`
    });

    // Notify librarians/admins
    const staffMembers = await User.find({ role: { $in: ['admin', 'librarian'] } });
    for (const staff of staffMembers) {
      await Notification.create({
        userId: staff._id,
        subject: `🔔 New Book Request: ${book.title}`,
        message: `Member "${req.user.name}" (ID: ${req.user._id}) has requested "${book.title}" (ISBN: ${book.isbn}).`
      });
    }

    // Write to audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'RESERVE_PLACE',
      details: `Placed a reservation hold on book "${book.title}" (ISBN: ${book.isbn})`
    });

    res.status(201).json({ success: true, reservation });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error processing hold reservation' });
  }
});

// @desc    Cancel a reservation
// @route   POST /api/reservations/cancel/:id
// @access  Private
router.post('/cancel/:id', protect, async (req, res) => {
  try {
    const reservation = await Reservation.findById(req.params.id).populate('bookId');
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found' });
    }

    // Check ownership
    if (req.user.role === 'member' && reservation.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this reservation' });
    }

    reservation.status = 'cancelled';
    await reservation.save();

    // Notify user
    await Notification.create({
      userId: reservation.userId,
      subject: `❌ Hold Cancelled: ${reservation.bookId.title}`,
      message: `Your reservation hold for the book "${reservation.bookId.title}" has been cancelled.`
    });

    // Write to audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'RESERVE_CANCEL',
      details: `Cancelled hold reservation ID ${reservation._id} for book "${reservation.bookId.title}"`
    });

    res.json({ success: true, reservation });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error cancelling reservation' });
  }
});

// @desc    Update reservation status (approve/reject)
// @route   PUT /api/reservations/:id/status
// @access  Private (Admin / Librarian)
router.put('/:id/status', protect, authorize('admin', 'librarian'), async (req, res) => {
  try {
    const { status } = req.body;
    if (!['pending', 'active', 'rejected', 'cancelled'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const reservation = await Reservation.findById(req.params.id).populate('bookId');
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found' });
    }

    reservation.status = status;
    await reservation.save();

    // Notify user
    let subject = '';
    let message = '';
    if (status === 'active') {
      subject = `📚 Reservation Approved: ${reservation.bookId.title}`;
      message = `Your reservation hold request for the book "${reservation.bookId.title}" has been approved! You can now borrow it.`;
    } else if (status === 'rejected') {
      subject = `❌ Reservation Rejected: ${reservation.bookId.title}`;
      message = `Your reservation hold request for the book "${reservation.bookId.title}" was rejected because the book is allocated to another member or currently unavailable.`;
    }

    if (subject) {
      await Notification.create({
        userId: reservation.userId,
        subject,
        message
      });
    }

    // Write to audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: status === 'active' ? 'RESERVE_APPROVE' : 'RESERVE_REJECT',
      details: `${status === 'active' ? 'Approved' : 'Rejected'} hold reservation ID ${reservation._id} for book "${reservation.bookId.title}"`
    });

    res.json({ success: true, reservation });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error updating reservation status' });
  }
});

// @desc    Delete a reservation
// @route   DELETE /api/reservations/:id
// @access  Private (Admin / Librarian)
router.delete('/:id', protect, authorize('admin', 'librarian'), async (req, res) => {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found' });
    }

    await Reservation.findByIdAndDelete(req.params.id);

    // Write to audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'RESERVE_DELETE',
      details: `Deleted hold reservation record with ID: ${req.params.id}`
    });

    res.json({ success: true, message: 'Reservation deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error deleting reservation' });
  }
});

module.exports = router;
