const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const Loan = require('../models/Loan');
const { protect, authorize } = require('../middleware/auth');

// @desc    Get all library users (librarians + members)
// @route   GET /api/members
// @access  Private (Admin / Librarian)
router.get('/', protect, authorize('admin', 'librarian'), async (req, res) => {
  try {
    const search = req.query.search || '';
    let query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    // Exclude password from selection
    const members = await User.find(query).select('-password').sort({ joinDate: -1 });

    // Populate active loans count for each user dynamically
    const membersWithLoans = await Promise.all(
      members.map(async (member) => {
        const activeLoans = await Loan.countDocuments({
          userId: member._id,
          status: { $in: ['issued', 'overdue'] }
        });
        const overdueLoans = await Loan.countDocuments({
          userId: member._id,
          status: 'overdue'
        });
        
        // Sum total unpaid fines
        const loansWithFines = await Loan.find({
          userId: member._id,
          fineStatus: 'unpaid'
        });
        const totalFines = loansWithFines.reduce((acc, curr) => acc + curr.fineAmount, 0);

        return {
          ...member.toObject(),
          activeLoansCount: activeLoans,
          overdueLoansCount: overdueLoans,
          pendingFinesAmount: totalFines
        };
      })
    );

    res.json({ success: true, count: membersWithLoans.length, members: membersWithLoans });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error retrieving members directory' });
  }
});

// @desc    Admin create user (librarian or member)
// @route   POST /api/members
// @access  Private (Admin only)
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { name, email, password, phone, address, role } = req.body;

    if (!name || !email || !password || !phone || !address || !role) {
      return res.status(400).json({ success: false, message: 'Please provide all fields' });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ success: false, message: 'Email address already registered' });
    }

    const member = await User.create({
      name,
      email,
      password, // hashed in model pre-save hook
      phone,
      address,
      role
    });

    // Write to audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'MEMBER_CREATE',
      details: `Created new user: "${name}" (Role: ${role}, Email: ${email})`
    });

    res.status(201).json({
      success: true,
      member: {
        id: member._id,
        name: member.name,
        email: member.email,
        role: member.role,
        phone: member.phone,
        address: member.address,
        status: member.status,
        joinDate: member.joinDate
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error creating user' });
  }
});
// @desc    Get active user profile
// @route   GET /api/members/profile
// @access  Private
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        phone: user.phone,
        address: user.address,
        status: user.status,
        joinDate: user.joinDate
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error retrieving profile' });
  }
});

// @desc    Update active user profile
// @route   PUT /api/members/profile
// @access  Private
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, email, phone, address, avatar } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Verify email uniqueness if updated
    if (email && email !== user.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) {
        return res.status(400).json({ success: false, message: 'Email is already taken' });
      }
      user.email = email;
    }

    user.name = name || user.name;
    user.phone = phone || user.phone;
    user.address = address || user.address;
    if (avatar !== undefined) {
      user.avatar = avatar;
    }

    await user.save();

    // Audit log
    await AuditLog.create({
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      action: 'PROFILE_UPDATE',
      details: 'Updated profile details & settings'
    });

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        phone: user.phone,
        address: user.address,
        status: user.status,
        joinDate: user.joinDate
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error updating profile' });
  }
});

// @desc    Update active user password
// @route   PUT /api/members/profile/password
// @access  Private
router.put('/profile/password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Please provide current and new passwords' });
    }

    // Need to select password explicitly
    const user = await User.findById(req.user._id).select('+password');

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword; // Hashed automatically in pre-save hook
    await user.save();

    // Audit log
    await AuditLog.create({
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      action: 'PASSWORD_CHANGE',
      details: 'Changed profile password securely'
    });

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error updating password' });
  }
});

// @desc    Approve a pending user registration
// @route   PUT /api/members/:id/approve
// @access  Private (Admin only)
router.put('/:id/approve', protect, authorize('admin'), async (req, res) => {
  try {
    const member = await User.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (member.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'User is not pending approval' });
    }

    member.status = 'active';
    await member.save();

    // Create an approval notification for the user
    await Notification.create({
      userId: member._id,
      subject: '✓ Account Approved!',
      message: `Dear ${member.name}, your librarian account application has been approved by the admin. You can now log in using your registered email and password.`
    });

    // Write audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'LIBRARIAN_APPROVE',
      details: `Approved librarian account registration for: "${member.name}" (${member.email})`
    });

    res.json({ success: true, member });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error during user approval' });
  }
});

// @desc    Update member status (block/unblock)
// @route   PUT /api/members/:id/status
// @access  Private (Admin only)
router.put('/:id/status', protect, authorize('admin'), async (req, res) => {
  try {
    const { status } = req.body;

    if (!status || !['active', 'blocked'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid status: active or blocked' });
    }

    const member = await User.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Prevent Admin from blocking themselves
    if (member._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Admin cannot change their own account status' });
    }

    member.status = status;
    await member.save();

    // Write audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: status === 'blocked' ? 'MEMBER_BLOCK' : 'MEMBER_UNBLOCK',
      details: `${status === 'blocked' ? 'Blocked' : 'Unblocked'} account ID ${member._id} ("${member.name}")`
    });

    res.json({ success: true, member });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error setting user status' });
  }
});

// @desc    Delete a user
// @route   DELETE /api/members/:id
// @access  Private (Admin only)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const member = await User.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Prevent Admin from deleting themselves
    if (member._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Admin cannot delete their own account' });
    }

    // Check if the user has active loans
    const activeLoans = await Loan.countDocuments({
      userId: req.params.id,
      status: { $in: ['issued', 'overdue'] }
    });

    if (activeLoans > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete this user because they currently have ${activeLoans} active book loan(s) pending return`
      });
    }

    const name = member.name;
    const role = member.role;
    await User.deleteOne({ _id: req.params.id });

    // Write to audit log
    await AuditLog.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'MEMBER_DELETE',
      details: `Deleted user: "${name}" (Role: ${role}, ID: ${req.params.id})`
    });

    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error deleting user' });
  }
});

module.exports = router;
