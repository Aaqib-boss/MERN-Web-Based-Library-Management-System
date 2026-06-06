const mongoose = require('mongoose');

const BookSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a book title'],
    trim: true
  },
  author: {
    type: String,
    required: [true, 'Please add an author'],
    trim: true
  },
  category: {
    type: String,
    required: [true, 'Please add a category/genre']
  },
  isbn: {
    type: String,
    required: [true, 'Please add an ISBN code'],
    unique: true,
    trim: true
  },
  quantity: {
    type: Number,
    required: [true, 'Please add total stock quantity'],
    min: 0
  },
  availableCopies: {
    type: Number,
    required: [true, 'Please add available copies'],
    min: 0
  },
  rackNumber: {
    type: String,
    default: 'A-1'
  },
  coverImage: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  }
});

module.exports = mongoose.model('Book', BookSchema);
