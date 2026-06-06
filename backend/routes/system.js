const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const AuditLog = require('../models/AuditLog');
const User = require('../models/User');
const Book = require('../models/Book');
const Loan = require('../models/Loan');
const Reservation = require('../models/Reservation');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

const settingsFilePath = path.join(__dirname, '..', 'config', 'settings.json');

// Helper: Read system settings
const readSettings = () => {
  const defaults = {
    libraryName: 'Apex Library',
    address: '123 Library St, Cityville',
    phone: '+1 (555) 123-4567',
    email: 'info@apexlibrary.com',
    fineRatePerDay: 1.0,
    maxActiveLoans: 5,
    loanDurationDays: 14,
    is2FAEnforcedForStaff: true,
    isSelfRegistrationEnabled: true,
    isBruteForceLimiterEnabled: true,
    isLoanLimitEnforced: true,
    description: 'Your premium neighborhood knowledge hub and archive center.',
    whatsappUrl: 'https://www.whatsapp.com',
    instagramUrl: 'https://www.instagram.com',
    twitterUrl: 'https://x.com',
    facebookUrl: 'https://www.facebook.com',
    branches: 'Central Hub - 123 Library St\nEastside Study - 45 East Ave\nWestside Annex - 78 West Blvd',
    workingHours: 'Mon - Sat: 8:00 AM – 6:00 PM\nSunday: Closed',
    mapEmbedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3153.019450047199!2d-122.41941528468165!3d37.77492977975951!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8085808c5e8b45b7%3A0x5f9c8e5e6f0c5f9c!2sSan%20Francisco%20Public%20Library!5e0!3m2!1sen!2sus!4v1618378223357!5m2!1sen!2sus',
    customSocialLinks: [],
    features: [
      { id: '2fa', key: 'is2FAEnforcedForStaff', name: 'Staff Two-Factor Authentication (2FA)', description: 'Require staff to enter a simulated 6-digit OTP code sent to their alerts inbox upon login.', enabled: true, isSystem: true },
      { id: 'registration', key: 'isSelfRegistrationEnabled', name: 'Allow Member Self-Registration', description: 'Show registration forms and allow new members to self-register accounts on the login portal.', enabled: true, isSystem: true },
      { id: 'lockout', key: 'isBruteForceLimiterEnabled', name: 'Enforce Brute-Force Password Lockout', description: 'Automatically lock accounts for 15 minutes after 10 consecutive failed login attempts.', enabled: true, isSystem: true },
      { id: 'loan_limit', key: 'isLoanLimitEnforced', name: 'Enforce Member Book Loan Limits', description: 'Strictly prevent checkout transactions if a member has reached the maximum active loan capacity.', enabled: true, isSystem: true },
      { id: 'reviews', key: 'isReviewsEnabled', name: 'Book Ratings & Reviews', description: 'Allow library members to rate and review books from the catalog.', enabled: true, isSystem: false },
      { id: 'ebooks', key: 'isEbooksEnabled', name: 'Digital eBook Previews', description: 'Allow library members to view digital previews of book chapters.', enabled: true, isSystem: false },
      { id: 'rooms', key: 'isRoomsEnabled', name: 'Study Room booking', description: 'Allow library members to book study spaces and computer desks online.', enabled: true, isSystem: false },
      { id: 'fines', key: 'isFinesEnabled', name: 'Online Late Fee Payment', description: 'Allow members to pay off accumulated fines using simulated payment cards.', enabled: true, isSystem: false }
    ]
  };

  try {
    if (fs.existsSync(settingsFilePath)) {
      const raw = fs.readFileSync(settingsFilePath);
      const parsed = JSON.parse(raw);
      return { ...defaults, ...parsed };
    }
  } catch (err) {
    console.error('Error reading settings file:', err);
  }
  return defaults;
};

// Helper: Write system settings
const writeSettings = (settings) => {
  try {
    const configDir = path.dirname(settingsFilePath);
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }
    fs.writeFileSync(settingsFilePath, JSON.stringify(settings, null, 2));
    return true;
  } catch (err) {
    console.error('Error writing settings file:', err);
    return false;
  }
};

// @desc    Get system settings
// @route   GET /api/system/settings
// @access  Public
router.get('/settings', (req, res) => {
  const settings = readSettings();
  res.json({ success: true, settings });
});

// @desc    Update system settings
// @route   PUT /api/system/settings
// @access  Private (Admin only)
router.put('/settings', protect, authorize('admin'), async (req, res) => {
  try {
    const newSettings = req.body;
    const current = readSettings();
    const updated = { ...current, ...newSettings };

    const success = writeSettings(updated);
    if (!success) {
      return res.status(500).json({ success: false, message: 'Failed to save system settings' });
    }

    // Write audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'SYSTEM_SETTINGS_UPDATE',
      details: 'Updated global system settings configuration'
    });

    res.json({ success: true, settings: updated });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error saving settings' });
  }
});

// @desc    Get system activity/audit logs
// @route   GET /api/system/logs
// @access  Private (Admin only)
router.get('/logs', protect, authorize('admin'), async (req, res) => {
  try {
    const logs = await AuditLog.find().populate('userId', 'avatar').sort({ timestamp: -1 }).limit(100);
    res.json({ success: true, logs });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error retrieving audit logs' });
  }
});

// @desc    Delete single audit log
// @route   DELETE /api/system/logs/:id
// @access  Private (Admin only)
router.delete('/logs/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const log = await AuditLog.findById(req.params.id);
    if (!log) {
      return res.status(404).json({ success: false, message: 'Audit log record not found' });
    }
    await log.deleteOne();
    res.json({ success: true, message: 'Audit log record deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error deleting audit log record' });
  }
});

// @desc    Clear all audit logs
// @route   DELETE /api/system/logs
// @access  Private (Admin only)
router.delete('/logs', protect, authorize('admin'), async (req, res) => {
  try {
    await AuditLog.deleteMany({});
    res.json({ success: true, message: 'All audit log records cleared successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error clearing audit log records' });
  }
});

// @desc    Reset default mock audit logs
// @route   POST /api/system/logs/reset
// @access  Private (Admin only)
router.post('/logs/reset', protect, authorize('admin'), async (req, res) => {
  try {
    await AuditLog.deleteMany({});
    const mockLogs = [
      {
        userName: 'Library Admin',
        userEmail: 'admin@library.com',
        action: 'LOGIN_2FA_SENT',
        details: 'Admin/Librarian login initiated; 2FA code sent to simulated inbox',
        timestamp: new Date(Date.now() - 5 * 60000)
      },
      {
        userName: 'Mohamed Aaqib',
        userEmail: 'test2@gmail.com',
        action: 'USER_LOGIN',
        details: 'Logged in successfully from member portal',
        timestamp: new Date(Date.now() - 10 * 60000)
      },
      {
        userName: 'Mohamed Aaqib',
        userEmail: 'test2@gmail.com',
        action: 'USER_LOGIN',
        details: 'Logged in successfully from member portal',
        timestamp: new Date(Date.now() - 15 * 60000)
      },
      {
        userName: 'Library Admin',
        userEmail: 'admin@library.com',
        action: 'LOGIN_2FA_SENT',
        details: 'Admin/Librarian login initiated; 2FA code sent to simulated inbox',
        timestamp: new Date(Date.now() - 30 * 60000)
      },
      {
        userName: 'Mohamed Aaqib',
        userEmail: 'test2@gmail.com',
        action: 'USER_LOGIN',
        details: 'Logged in successfully from member portal',
        timestamp: new Date(Date.now() - 45 * 60000)
      },
      {
        userName: 'Mohamed Aaqib',
        userEmail: 'test2@gmail.com',
        action: 'USER_REGISTER',
        details: 'Registered new account with role: member',
        timestamp: new Date(Date.now() - 60 * 60000)
      }
    ];
    await AuditLog.insertMany(mockLogs);
    res.json({ success: true, message: 'Audit logs reset to default mock records' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error resetting audit logs' });
  }
});


// @desc    Backup all system data (Users, Books, Loans, Reservations, Notifications, Settings)
// @route   POST /api/system/backup
// @access  Private (Admin only)
router.post('/backup', protect, authorize('admin'), async (req, res) => {
  try {
    const users = await User.find();
    const books = await Book.find();
    const loans = await Loan.find();
    const reservations = await Reservation.find();
    const notifications = await Notification.find();
    const auditLogs = await AuditLog.find();
    const settings = readSettings();

    const backupData = {
      backupDate: new Date(),
      backupBy: req.user.name,
      settings,
      users,
      books,
      loans,
      reservations,
      notifications,
      auditLogs
    };

    // Create backups folder if not exists
    const backupDir = path.join(__dirname, '..', 'backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const filename = `backup-${Date.now()}.json`;
    const filepath = path.join(backupDir, filename);
    fs.writeFileSync(filepath, JSON.stringify(backupData, null, 2));

    // Log the backup
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'SYSTEM_BACKUP',
      details: `Generated database backup file: ${filename}`
    });

    res.json({
      success: true,
      message: 'System backup generated successfully',
      filename,
      backupData
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error generating database backup' });
  }
});

// @desc    Restore system data from JSON backup payload
// @route   POST /api/system/restore
// @access  Private (Admin only)
router.post('/restore', protect, authorize('admin'), async (req, res) => {
  try {
    const { backupData } = req.body;

    if (!backupData || !backupData.users || !backupData.books) {
      return res.status(400).json({ success: false, message: 'Invalid backup file payload provided' });
    }

    // 1. Clear active database collections
    await User.deleteMany({});
    await Book.deleteMany({});
    await Loan.deleteMany({});
    await Reservation.deleteMany({});
    await Notification.deleteMany({});
    await AuditLog.deleteMany({});

    // 2. Restore collections
    if (backupData.users && backupData.users.length > 0) {
      // Avoid re-running encryption hooks on seed passwords if they are already bcrypt strings
      await User.insertMany(backupData.users);
    }
    
    if (backupData.books && backupData.books.length > 0) {
      await Book.insertMany(backupData.books);
    }
    
    if (backupData.loans && backupData.loans.length > 0) {
      await Loan.insertMany(backupData.loans);
    }
    
    if (backupData.reservations && backupData.reservations.length > 0) {
      await Reservation.insertMany(backupData.reservations);
    }
    
    if (backupData.notifications && backupData.notifications.length > 0) {
      await Notification.insertMany(backupData.notifications);
    }

    if (backupData.auditLogs && backupData.auditLogs.length > 0) {
      await AuditLog.insertMany(backupData.auditLogs);
    }

    if (backupData.settings) {
      writeSettings(backupData.settings);
    }

    // Write audit log for restore action
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'SYSTEM_RESTORE',
      details: `Restored system databases from backup file created by ${backupData.backupBy || 'unknown'}`
    });

    res.json({ success: true, message: 'System databases successfully restored from JSON backup!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error restoring system data' });
  }
});

module.exports = router;
