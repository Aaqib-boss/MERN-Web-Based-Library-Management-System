const mongoose = require('mongoose');
const conn = require('./config/db');
const Loan = require('./models/Loan');

const run = async () => {
  await conn();
  const allLoans = await Loan.find({});
  console.log('Total Loans in DB:', allLoans.length);
  allLoans.forEach(l => {
    console.log(`ID: ${l._id}, bookId: ${l.bookId}, userId: ${l.userId}, status: ${l.status}, fineStatus: ${l.fineStatus}`);
  });
  mongoose.connection.close();
};

run();
