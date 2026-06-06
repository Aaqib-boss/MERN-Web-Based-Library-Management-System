const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const { protect } = require('../middleware/auth');

const settingsFilePath = path.join(__dirname, '..', 'config', 'settings.json');

// Helper: Read active configuration settings
const getSettings = () => {
  const defaults = {
    is2FAEnforcedForStaff: true,
    isSelfRegistrationEnabled: true,
    isBruteForceLimiterEnabled: true
  };
  try {
    if (fs.existsSync(settingsFilePath)) {
      const raw = fs.readFileSync(settingsFilePath);
      return { ...defaults, ...JSON.parse(raw) };
    }
  } catch (err) {
    console.error('Error reading settings in auth routes:', err);
  }
  return defaults;
};

// Brute-force protection rate limiter for login
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit each IP to 30 login requests per window
  message: { success: false, message: 'Too many login attempts, please try again after 15 minutes' }
});

// Helper: Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'apex_library_super_secret_jwt_token_key_2026_@!', {
    expiresIn: process.env.JWT_EXPIRE || '2h'
  });
};

// @desc    Register a member
// @route   POST /api/auth/register
// @access  Public
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, address, role } = req.body;

    // Check if self-registration is enabled
    const systemSettings = getSettings();
    if (systemSettings.isSelfRegistrationEnabled === false) {
      return res.status(403).json({ success: false, message: 'Public account registration is currently disabled by the administrator.' });
    }

    // Check if user already exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ success: false, message: 'Email address already registered' });
    }

    // Determine role (default to member unless created by admin, but let's allow setting it)
    const userRole = role && ['member', 'librarian', 'admin'].includes(role) ? role : 'member';

    // Create user
    const isLibrarian = userRole === 'librarian';
    user = await User.create({
      name,
      email,
      password,
      phone,
      address,
      role: userRole,
      status: isLibrarian ? 'pending' : 'active'
    });

    if (isLibrarian) {
      // Find all admins
      const admins = await User.find({ role: 'admin' });
      for (const admin of admins) {
        await Notification.create({
          userId: admin._id,
          subject: '🔔 New Staff Application Request',
          message: `Librarian application received from: ${name} (${email}). Please review and approve/reject it in your admin panel.`
        });
      }

      // Write to audit log
      await AuditLog.create({
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        action: 'LIBRARIAN_REGISTER_REQUEST',
        details: `Librarian application submitted for approval: ${user.email}`
      });

      return res.status(201).json({
        success: true,
        pendingApproval: true,
        message: 'Librarian registration request submitted. It is pending administrator approval.'
      });
    }

    // Create a welcome notification
    await Notification.create({
      userId: user._id,
      subject: 'Welcome to Apex Library!',
      message: `Dear ${name}, your library account has been successfully created. Your Member ID is ${user._id}. Please log in to start browsing books.`
    });

    // Write to audit log
    await AuditLog.create({
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      action: 'USER_REGISTER',
      details: `Registered new account with role: ${user.role}`
    });

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        phone: user.phone,
        address: user.address,
        joinDate: user.joinDate
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error during registration' });
  }
});

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password, expectedRole } = req.body;

    // Validate inputs
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check if account is pending approval
    if (user.status === 'pending') {
      return res.status(403).json({ success: false, message: 'Your staff account registration request is pending administrator approval.' });
    }

    // Check if account is blocked
    if (user.status === 'blocked') {
      return res.status(403).json({ success: false, message: 'Your account is blocked. Please contact the administrator.' });
    }

    // Check if account is locked
    const systemSettings = getSettings();
    const enforceLockout = systemSettings.isBruteForceLimiterEnabled !== false;

    if (enforceLockout && user.lockUntil && user.lockUntil > Date.now()) {
      const remainingMinutes = Math.ceil((user.lockUntil - Date.now()) / (60 * 1000));
      return res.status(403).json({
        success: false,
        message: `Account locked due to consecutive failures. Try again in ${remainingMinutes} minute(s).`
      });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      if (enforceLockout) {
        // Increment login attempts
        user.loginAttempts += 1;
        if (user.loginAttempts >= 10) {
          user.lockUntil = Date.now() + 15 * 60 * 1000; // Lock for 15 mins
          user.loginAttempts = 0; // reset attempts
          await user.save();
          return res.status(403).json({
            success: false,
            message: 'Account locked due to 10 consecutive failures. Try again in 15 minutes.'
          });
        }
        await user.save();
      }
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Validate if they are attempting to log into the correct portal (Admin, Librarian, or Member)
    if (expectedRole && expectedRole !== user.role) {
      return res.status(403).json({
        success: false,
        message: `Unauthorized portal access. You cannot log in as a ${user.role} through the ${expectedRole} portal.`
      });
    }

    // Reset login attempts
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    // Check for Two-Factor Authentication (2FA) for Admin & Librarians
    const enforce2FA = systemSettings.is2FAEnforcedForStaff !== false;
    if ((user.role === 'admin' || user.role === 'librarian') && enforce2FA) {
      // We will enforce simulated 2FA by default for security, or check is2FAEnabled
      // Let's generate a 6-digit OTP code
      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      user.twoFactorTempCode = otpCode;
      user.twoFactorExpires = Date.now() + 5 * 60 * 1000; // 5 minutes expiration
      await user.save();

      // Create a simulated 2FA Notification alert
      await Notification.create({
        userId: user._id,
        subject: '🔒 Simulated 2FA Security Code',
        message: `Your library session verification code is: ${otpCode}. This code is valid for 5 minutes.`
      });

      // Write to audit log
      await AuditLog.create({
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        action: 'LOGIN_2FA_SENT',
        details: 'Admin/Librarian login initiated; 2FA code sent to simulated inbox'
      });

      // Return partial authorization
      const tempToken = jwt.sign({ id: user._id, isTemp: true }, process.env.JWT_SECRET || 'apex_library_super_secret_jwt_token_key_2026_@!', {
        expiresIn: '5m'
      });

      console.log(`\n==================================================`);
      console.log(`[SECURITY] Simulated 2FA Code for ${user.email}: ${otpCode}`);
      console.log(`==================================================\n`);

      return res.json({
        success: true,
        require2FA: true,
        tempToken,
        userId: user._id,
        code: otpCode
      });
    }

    // Standard Staff or Member Login (Staff logs in directly if 2FA disabled)
    const token = generateToken(user._id);

    // Audit log
    await AuditLog.create({
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      action: 'USER_LOGIN',
      details: `Logged in successfully from ${user.role === 'member' ? 'member' : 'staff'} portal (2FA: ${enforce2FA ? 'yes' : 'no'})`
    });

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        phone: user.phone,
        address: user.address,
        joinDate: user.joinDate
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error during login' });
  }
});

// @desc    Verify 2FA for Admin/Librarian
// @route   POST /api/auth/verify-2fa
// @access  Public
router.post('/verify-2fa', async (req, res) => {
  try {
    const { otpCode, tempToken } = req.body;

    if (!otpCode || !tempToken) {
      return res.status(400).json({ success: false, message: 'Please provide verification code and token' });
    }

    // Verify temp token
    let decoded;
    try {
      decoded = jwt.verify(tempToken, process.env.JWT_SECRET || 'apex_library_super_secret_jwt_token_key_2026_@!');
    } catch (err) {
      return res.status(401).json({ success: false, message: 'Verification session expired. Please login again.' });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    if (user.status === 'pending') {
      return res.status(403).json({ success: false, message: 'Your account is pending administrator approval.' });
    }

    if (user.status === 'blocked') {
      return res.status(403).json({ success: false, message: 'Your account is blocked. Please contact the administrator.' });
    }

    // Verify OTP Code
    if (user.twoFactorTempCode !== otpCode || !user.twoFactorExpires || user.twoFactorExpires < Date.now()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired authentication code' });
    }

    // Clear temp code
    user.twoFactorTempCode = undefined;
    user.twoFactorExpires = undefined;
    await user.save();

    // Generate final token
    const token = generateToken(user._id);

    // Audit log
    await AuditLog.create({
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      action: 'LOGIN_SUCCESS_2FA',
      details: 'Admin/Librarian session authenticated via 2FA'
    });

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        phone: user.phone,
        address: user.address,
        joinDate: user.joinDate
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error during 2FA verification' });
  }
});

// @desc    Forgot Password - Request code
// @route   POST /api/auth/forgot-password
// @access  Public
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      // Don't leak user existence in production, but let's be friendly for this LMS simulator
      return res.status(404).json({ success: false, message: 'No account found with this email' });
    }

    // Generate a reset code
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    user.twoFactorTempCode = resetCode;
    user.twoFactorExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
    await user.save();

    // Create a simulated Notification Email
    await Notification.create({
      userId: user._id,
      subject: '🔑 Password Reset Request',
      message: `You requested a password reset. Your verification code is: ${resetCode}. Use this code or click the reset link in your portal to update your credentials. This code expires in 15 minutes.`
    });

    await AuditLog.create({
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      action: 'FORGOT_PASSWORD_REQUEST',
      details: 'Password reset code generated and sent to simulated inbox'
    });

    console.log(`\n==================================================`);
    console.log(`[SECURITY] Simulated Password Reset Code: ${resetCode}`);
    console.log(`==================================================\n`);

    res.json({ 
      success: true, 
      message: 'Reset code sent to your simulated email alerts drawer', 
      userId: user._id,
      code: resetCode
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error during forgot password process' });
  }
});

// @desc    Reset Password using code
// @route   POST /api/auth/reset-password
// @access  Public
router.post('/reset-password', async (req, res) => {
  try {
    const { userId, code, password } = req.body;

    if (!userId || !code || !password) {
      return res.status(400).json({ success: false, message: 'Missing fields' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Verify OTP Code
    if (user.twoFactorTempCode !== code || !user.twoFactorExpires || user.twoFactorExpires < Date.now()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired password reset code' });
    }

    // Update password
    user.password = password; // pre-save hook will hash it
    user.twoFactorTempCode = undefined;
    user.twoFactorExpires = undefined;
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    // Send confirmation email/alert
    await Notification.create({
      userId: user._id,
      subject: '✓ Password Changed Successfully',
      message: 'Your Apex Library account password has been successfully updated. If you did not make this change, please alert library staff immediately.'
    });

    await AuditLog.create({
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      action: 'PASSWORD_RESET_SUCCESS',
      details: 'User password was successfully reset using verification OTP code'
    });

    res.json({ success: true, message: 'Password updated successfully. You can now log in.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error during password reset' });
  }
});

module.exports = router;
