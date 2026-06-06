const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Book = require('../models/Book');
const AuditLog = require('../models/AuditLog');
const { protect, authorize } = require('../middleware/auth');

// Configure disk storage for Multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = path.join(__dirname, '../uploads/books');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'book_' + uniqueSuffix + path.extname(file.originalname));
  }
});

// File filter for JPG, PNG, WEBP
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file format. Only JPG, PNG, and WEBP are accepted.'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: fileFilter
});

// @desc    Upload book cover image
// @route   POST /api/books/upload
// @access  Private (Admin only)
router.post('/upload', protect, authorize('admin'), (req, res) => {
  upload.single('coverImage')(req, res, function (err) {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ success: false, message: 'File is too large. Max size is 2MB.' });
      }
      return res.status(400).json({ success: false, message: `Upload error: ${err.message}` });
    } else if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select an image file to upload.' });
    }

    const filePath = `/uploads/books/${req.file.filename}`;
    res.json({ success: true, filePath });
  });
});

// @desc    Get all books (with search filters & pagination)
// @route   GET /api/books
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 6;
    const skip = (page - 1) * limit;

    const { search, category, availability } = req.query;

    let query = {};

    // Search query
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } },
        { isbn: { $regex: search, $options: 'i' } }
      ];
    }

    // Category filter
    if (category && category !== 'All') {
      query.category = category;
    }

    // Availability filter
    if (availability === 'Available') {
      query.availableCopies = { $gt: 0 };
    } else if (availability === 'Out of Stock') {
      query.availableCopies = 0;
    }

    const totalBooks = await Book.countDocuments(query);
    const books = await Book.find(query).skip(skip).limit(limit);

    res.json({
      success: true,
      count: books.length,
      totalPages: Math.ceil(totalBooks / limit),
      currentPage: page,
      totalBooks,
      books
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error fetching books catalog' });
  }
});

// @desc    Get single book
// @route   GET /api/books/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }
    res.json({ success: true, book });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error retrieving book' });
  }
});

// @desc    Add a new book
// @route   POST /api/books
// @access  Private (Admin / Librarian)
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { title, author, category, isbn, quantity, rackNumber, coverImage, coverUrl, description } = req.body;

    if (!title || !author || !category || !isbn || quantity === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    // Check duplicate ISBN
    const existing = await Book.findOne({ isbn });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Book with this ISBN code already exists' });
    }

    const book = await Book.create({
      title,
      author,
      category,
      isbn,
      quantity,
      availableCopies: quantity, // initially, available = total stock
      rackNumber: rackNumber || 'A-1',
      coverImage: coverImage || coverUrl || '',
      description: description || ''
    });

    // Write to audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'BOOK_ADD',
      details: `Added new book: "${title}" by ${author} (ISBN: ${isbn}), Stock: ${quantity}`
    });

    res.status(201).json({ success: true, book });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error saving book' });
  }
});

// @desc    Update book details
// @route   PUT /api/books/:id
// @access  Private (Admin / Librarian)
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { title, author, category, isbn, quantity, rackNumber, coverImage, coverUrl, description } = req.body;

    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    // Recalculate available copies if total quantity changes
    if (quantity !== undefined && quantity !== book.quantity) {
      const difference = quantity - book.quantity;
      const newAvailable = book.availableCopies + difference;
      if (newAvailable < 0) {
        return res.status(400).json({
          success: false,
          message: `Cannot reduce total stock to ${quantity} copies because there are currently ${book.quantity - book.availableCopies} copies currently issued to members.`
        });
      }
      book.availableCopies = newAvailable;
      book.quantity = quantity;
    }

    book.title = title || book.title;
    book.author = author || book.author;
    book.category = category || book.category;
    book.isbn = isbn || book.isbn;
    book.rackNumber = rackNumber || book.rackNumber;
    
    const cover = coverImage !== undefined ? coverImage : (coverUrl !== undefined ? coverUrl : undefined);
    if (cover !== undefined) {
      book.coverImage = cover;
    }
    
    book.description = description !== undefined ? description : book.description;

    await book.save();

    // Write to audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'BOOK_UPDATE',
      details: `Updated book record ID ${book._id} ("${book.title}")`
    });

    res.json({ success: true, book });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error updating book' });
  }
});

// @desc    Delete a book record
// @route   DELETE /api/books/:id
// @access  Private (Admin / Librarian)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    // Check if there are issued copies that are not returned
    if (book.availableCopies !== book.quantity) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete this book record because some copies are currently issued to members'
      });
    }

    const title = book.title;
    await Book.deleteOne({ _id: req.params.id });

    // Write to audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'BOOK_DELETE',
      details: `Deleted book record: "${title}" (ID: ${req.params.id})`
    });

    res.json({ success: true, message: 'Book record deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error deleting book record' });
  }
});

module.exports = router;
