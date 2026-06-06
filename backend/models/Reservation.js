const mongoose = require('mongoose');

const ReservationSchema = new mongoose.Schema({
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
  reservationDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'cancelled', 'completed'],
    default: 'pending'
  }
});

// Pre-save hook to generate custom reservation ID matching HLDXXXXXX
ReservationSchema.pre('save', async function() {
  if (this.isNew && !this._id) {
    let idUnique = false;
    let customId = '';
    while (!idUnique) {
      const randDigits = Math.floor(100000 + Math.random() * 900000);
      customId = `HLD${randDigits}`;
      const existing = await mongoose.model('Reservation').findOne({ _id: customId });
      if (!existing) {
        idUnique = true;
      }
    }
    this._id = customId;
  }
});

module.exports = mongoose.model('Reservation', ReservationSchema);

