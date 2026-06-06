require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = async () => {
  const conn = require('./config/db');
  await conn();
};
const User = require('./models/User');
const Book = require('./models/Book');

const app = express();

const path = require('path');
const fs = require('fs');
const uploadsDir = path.join(__dirname, 'uploads/books');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middlewares
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Route Imports
const authRoutes = require('./routes/auth');
const bookRoutes = require('./routes/books');
const loanRoutes = require('./routes/loans');
const reservationRoutes = require('./routes/reservations');
const memberRoutes = require('./routes/members');
const notificationRoutes = require('./routes/notifications');
const dashboardRoutes = require('./routes/dashboard');
const systemRoutes = require('./routes/system');

// Route Registrations
app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/system', systemRoutes);

// Health Check Root
app.get('/', (req, res) => {
  res.json({ status: 'success', message: 'Apex Library Management System API is running' });
});

// Database Seeding function
const seedDatabase = async () => {
  try {
    // 1. Seed Users if empty
    const usersCount = await User.countDocuments();
    if (usersCount === 0) {
      console.log('Seeding demo users...');
      
      // Admin (Librarian Admin demo)
      await User.create({
        name: 'Library Admin',
        email: 'admin@library.com',
        password: 'admin123', // Hashed in pre-save hook
        role: 'admin',
        phone: '1234567890',
        address: 'Central Admin Office, Gate 1',
        status: 'active'
      });

      // Librarian
      await User.create({
        name: 'System Librarian',
        email: 'librarian@library.com',
        password: 'librarian123', // Hashed in pre-save hook
        role: 'librarian',
        phone: '9876543210',
        address: 'Circulation Desk, Level 2',
        status: 'active'
      });

      // Member (John Doe demo)
      await User.create({
        name: 'John Doe',
        email: 'john.doe@email.com',
        password: 'member123', // Hashed in pre-save hook
        role: 'member',
        phone: '5554443322',
        address: '456 Elm St, Cityville',
        status: 'active'
      });

      console.log('Demo users seeded successfully!');
    }

    // 2. Seed Books if empty
    const booksCount = await Book.countDocuments();
    if (booksCount === 0) {
      console.log('Seeding sample books catalog...');

      await Book.insertMany([
        {
          title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
          author: 'Robert C. Martin',
          category: 'Technology',
          isbn: '9780132350884',
          quantity: 5,
          availableCopies: 5,
          rackNumber: 'T-102',
          coverImage: 'https://images-na.ssl-images-amazon.com/images/I/41xShZ1M9mL._SX376_BO1,204,203,200_.jpg',
          description: 'Even bad code can function. But if code isn\'t clean, it can bring a development organization to its knees. Every year, countless hours and significant resources are lost because of poorly written code. But it doesn\'t have to be that way.'
        },
        {
          title: 'Introduction to Algorithms, 3rd Edition',
          author: 'Thomas H. Cormen',
          category: 'Technology',
          isbn: '9780262033848',
          quantity: 3,
          availableCopies: 3,
          rackNumber: 'T-108',
          coverImage: 'https://images-na.ssl-images-amazon.com/images/I/41vOebIwcGL._SX385_BO1,204,203,200_.jpg',
          description: 'Some books on algorithms are rigorous but incomplete; others cover masses of material but lack rigor. Introduction to Algorithms uniquely combines rigor and comprehensiveness. The book covers a broad range of algorithms in depth.'
        },
        {
          title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
          author: 'Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides',
          category: 'Technology',
          isbn: '9780201633610',
          quantity: 4,
          availableCopies: 4,
          rackNumber: 'T-104',
          coverImage: 'https://images-na.ssl-images-amazon.com/images/I/51szD9HC9pL._SX395_BO1,204,203,200_.jpg',
          description: 'These four legendary authors present a catalog of simple and succinct solutions to commonly occurring design problems. Previously undocumented, these patterns allow designers to create more flexible, elegant, and ultimate reusable designs.'
        },
        {
          title: 'The Hobbit',
          author: 'J.R.R. Tolkien',
          category: 'Fantasy',
          isbn: '9780007440832',
          quantity: 6,
          availableCopies: 6,
          rackNumber: 'F-201',
          coverImage: 'https://images-na.ssl-images-amazon.com/images/I/51w+S-+8eLL._SY344_BO1,204,203,200_.jpg',
          description: 'Written for J.R.R. Tolkien\'s own children, The Hobbit met with instant critical acclaim when it was first published in 1937. Bilbo Baggins is a hobbit who enjoys a comfortable, unambitious life, rarely traveling any further than his hobbit-hole.'
        },
        {
          title: 'A Brief History of Time',
          author: 'Stephen Hawking',
          category: 'Science',
          isbn: '9780553380163',
          quantity: 3,
          availableCopies: 3,
          rackNumber: 'S-304',
          coverImage: 'https://images-na.ssl-images-amazon.com/images/I/51+nU1-4-2L._SX304_BO1,204,203,200_.jpg',
          description: 'A landmark volume in science writing by one of the great minds of our time, Stephen Hawking\'s book explores the most profound questions at the heart of the cosmos.'
        }
      ]);

      console.log('Sample books seeded successfully!');
    }
  } catch (err) {
    console.error('Error seeding database:', err);
  }
};

// Start Server
const PORT = process.env.PORT || 5000;
const startServer = async () => {
  await connectDB();
  await seedDatabase();
  app.listen(PORT, () => {
    console.log(`Server running in production mode on port ${PORT}`);
  });
};

startServer();
