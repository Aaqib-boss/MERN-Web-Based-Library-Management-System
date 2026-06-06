const express = require('express');
const router = express.Router();
const Book = require('../models/Book');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Reservation = require('../models/Reservation');
const { protect } = require('../middleware/auth');

// @desc    Get dashboard metrics & analytics
// @route   GET /api/dashboard
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    // 1. ADMIN & LIBRARIAN DASHBOARD STATS
    if (req.user.role === 'admin' || req.user.role === 'librarian') {
      const totalBooksCount = await Book.countDocuments();
      const totalMembersCount = await User.countDocuments({ role: 'member' });
      const activeIssuedCount = await Loan.countDocuments({ status: { $in: ['issued', 'overdue'] } });
      const overdueLoansCount = await Loan.countDocuments({ status: 'overdue' });

      // Calculate total stock sum and available copies sum
      const bookStockSums = await Book.aggregate([
        {
          $group: {
            _id: null,
            totalStock: { $sum: '$quantity' },
            totalAvailable: { $sum: '$availableCopies' }
          }
        }
      ]);

      const totalStock = bookStockSums[0] ? bookStockSums[0].totalStock : 0;
      const totalAvailable = bookStockSums[0] ? bookStockSums[0].totalAvailable : 0;
      
      // Availability ratio percentage
      const availabilityRatio = totalStock > 0 ? Math.round((totalAvailable / totalStock) * 100) : 0;

      // Genre Breakdown stock distribution
      const genreDistribution = await Book.aggregate([
        {
          $group: {
            _id: '$category',
            count: { $sum: 1 },
            stock: { $sum: '$quantity' }
          }
        },
        { $sort: { stock: -1 } }
      ]);

      const genreData = genreDistribution.map(item => ({
        genre: item._id,
        count: item.count,
        stock: item.stock
      }));

      // Recently added books
      const recentBooks = await Book.find().sort({ _id: -1 }).limit(4);

      return res.json({
        success: true,
        role: req.user.role,
        metrics: {
          totalBooks: totalStock,
          registeredMembers: totalMembersCount,
          issuedBooks: activeIssuedCount,
          overdueBooks: overdueLoansCount,
          availabilityRatio
        },
        genreData,
        recentBooks
      });
    }

    // 2. MEMBER DASHBOARD STATS
    if (req.user.role === 'member') {
      const activeLoansCount = await Loan.countDocuments({
        userId: req.user._id,
        status: { $in: ['issued', 'overdue'] }
      });

      // Sum active holds
      const holdsCount = await Reservation.countDocuments({
        userId: req.user._id,
        status: { $in: ['pending', 'active'] }
      });

      // Sum pending fines
      const loansWithFines = await Loan.find({
        userId: req.user._id,
        fineStatus: 'unpaid'
      });
      const pendingFines = loansWithFines.reduce((acc, curr) => acc + curr.fineAmount, 0);

      // Upcoming loan return deadlines (active loans sorted by due date)
      const upcomingLoans = await Loan.find({
        userId: req.user._id,
        status: { $in: ['issued', 'overdue'] }
      })
        .populate('bookId', 'title author isbn coverUrl')
        .sort({ dueDate: 1 })
        .limit(3);

      const recentBooks = await Book.find().sort({ _id: -1 }).limit(4);

      // Book stock ratios for members
      const bookStockSums = await Book.aggregate([
        {
          $group: {
            _id: null,
            totalStock: { $sum: '$quantity' },
            totalAvailable: { $sum: '$availableCopies' }
          }
        }
      ]);
      const totalStock = bookStockSums[0] ? bookStockSums[0].totalStock : 0;
      const totalAvailable = bookStockSums[0] ? bookStockSums[0].totalAvailable : 0;
      const availabilityRatio = totalStock > 0 ? Math.round((totalAvailable / totalStock) * 100) : 0;

      return res.json({
        success: true,
        role: req.user.role,
        metrics: {
          borrowedBooks: activeLoansCount,
          pendingFines,
          activeHolds: holdsCount,
          availabilityRatio
        },
        upcomingLoans,
        recentBooks
      });
    }

    res.status(400).json({ success: false, message: 'Invalid User Role' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error loading dashboard analytics' });
  }
});

module.exports = router;
