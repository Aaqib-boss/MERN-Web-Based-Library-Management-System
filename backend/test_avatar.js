const mongoose = require('mongoose');
const User = require('./models/User');

const run = async () => {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/library_system');
    console.log('Connected to MongoDB');
    
    // Find the admin user
    const user = await User.findOne({ role: 'admin' });
    if (!user) {
      console.log('Admin user not found');
      return;
    }
    
    console.log(`Original avatar length: ${user.avatar ? user.avatar.length : 0}`);
    
    // Set a mock avatar
    user.avatar = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    await user.save();
    console.log('Saved user with mock avatar');
    
    // Fetch user again
    const updatedUser = await User.findById(user._id);
    console.log(`Updated avatar length: ${updatedUser.avatar ? updatedUser.avatar.length : 0}`);
    
    // Reset to empty
    updatedUser.avatar = '';
    await updatedUser.save();
    console.log('Reset avatar back to empty');
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('Error:', error);
  }
};

run();
