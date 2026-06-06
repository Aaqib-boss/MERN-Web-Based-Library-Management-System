const mongoose = require('mongoose');

const LoanSchema = new mongoose.Schema({
  _id: {
    type: String
  },
  bookId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    required: true
  },
  userId: {
    type: String,
    ref: 'User',
    required: true
  },
  issueDate: {
    type: Date,
    default: Date.now
  },
  dueDate: {
    type: Date,
    required: true
  },
  returnDate: {
    type: Date
  },
  fineAmount: {
    type: Number,
    default: 0
  },
  fineStatus: {
    type: String,
    enum: ['unpaid', 'paid', 'none'],
    default: 'none'
  },
  status: {
    type: String,
    enum: ['issued', 'returned', 'overdue'],
    default: 'issued'
  }
});

// Pre-save hook to generate custom transaction ID matching TXNXXXXXX
LoanSchema.pre('save', async function() {
  if (this.isNew && !this._id) {
    let idUnique = false;
    let customId = '';
    while (!idUnique) {
      const randDigits = Math.floor(100000 + Math.random() * 900000);
      customId = `TXN${randDigits}`;
      const existing = await mongoose.model('Loan').findOne({ _id: customId });
      if (!existing) {
        idUnique = true;
      }
    }
    this._id = customId;
  }
});

module.exports = mongoose.model('Loan', LoanSchema);

