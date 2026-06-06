import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export const ProfileView = () => {
  const { user, updateProfile, changePassword, showToast } = useAuth();

  // Profile Form States
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [avatarBase64, setAvatarBase64] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);

  // Password Change Form States
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassModal, setShowPassModal] = useState(false);
  const [passLoading, setPassLoading] = useState(false);

  // Pre-fill profile forms with user state
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
      setAddress(user.address || '');
      setAvatarBase64(user.avatar || '');
    }
  }, [user]);

  // Handle avatar image file reading to base64 conversion
  const handleAvatarFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      e.target.value = '';
      return showToast('Image file size must be less than 2MB', 'error');
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarBase64(reader.result); // Base64 data URI
      showToast('Photo uploaded! Click "Save Changes" to sync.', 'info');
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !phone || !address) {
      return showToast('Please fill all required profile fields', 'error');
    }
    if (phone.length !== 10 || !/^\d+$/.test(phone)) {
      return showToast('Phone number must be exactly 10 digits', 'error');
    }

    setProfileLoading(true);
    try {
      await updateProfile({
        name,
        email,
        phone,
        address,
        avatar: avatarBase64
      });
    } catch (err) {
      console.error(err);
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      return showToast('Please fill all password fields', 'error');
    }
    if (newPassword !== confirmPassword) {
      return showToast('New passwords do not match', 'error');
    }
    if (newPassword.length !== 5) {
      return showToast('Password must be exactly 5 characters long', 'error');
    }

    setPassLoading(true);
    try {
      const result = await changePassword(currentPassword, newPassword);
      if (result && result.success) {
        setShowPassModal(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setPassLoading(false);
    }
  };

  const roleLabel = user ? (user.role === 'admin' ? 'Administrator' : user.role === 'librarian' ? 'Staff Librarian' : 'Library Member') : 'User';

  return (
    <div className="tab-panel">
      <div className="profile-layout-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 2.2fr', gap: 30 }}>
        
        {/* LEFT COLUMN: AVATAR CARD */}
        <div className="profile-card-left">
          <div className="profile-avatar-wrapper">
            <div className="profile-avatar-inner">
              {avatarBase64 ? (
                <img 
                  src={avatarBase64} 
                  alt="Profile Avatar" 
                />
              ) : (
                <span className="profile-avatar-fallback">
                  {name ? name.charAt(0).toUpperCase() : 'U'}
                </span>
              )}
            </div>
          </div>

          <h4 className="profile-user-name">{name || 'Apex User'}</h4>
          <span className="profile-user-role">{roleLabel}</span>
          
          <div className="profile-btn-group">
            <label htmlFor="profile-avatar-input" className="btn btn-sm btn-premium-primary" style={{ cursor: 'pointer', margin: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              📷 Upload Photo
            </label>
            <input 
              type="file" 
              id="profile-avatar-input" 
              accept="image/*" 
              onChange={handleAvatarFileChange}
              style={{ display: 'none' }}
            />
            {avatarBase64 && (
              <button
                type="button"
                className="btn btn-sm btn-premium-danger"
                onClick={() => {
                  setAvatarBase64('');
                  const fileInput = document.getElementById('profile-avatar-input');
                  if (fileInput) fileInput.value = '';
                  showToast('Photo removed! Click "Save Changes" to sync.', 'info');
                }}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                ❌ Remove Photo
              </button>
            )}
          </div>

          <button 
            type="button" 
            className="btn btn-premium-secondary w-100" 
            onClick={() => setShowPassModal(true)}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          >
            🔒 Change Password
          </button>
        </div>

        {/* RIGHT COLUMN: INFORMATION FORM */}
        <div className="panel-card" style={{ padding: 30 }}>
          <h3 className="panel-title" style={{ marginBottom: 24, fontSize: 18, borderBottom: '2px solid var(--text-main)', paddingBottom: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Personal Account Information
          </h3>
          
          <form onSubmit={handleProfileSubmit}>
            <div className="profile-input-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="profile-name" style={{ fontWeight: 700 }}>Full Name</label>
                <input 
                  type="text" 
                  id="profile-name" 
                  className="form-control" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="form-label" htmlFor="profile-email" style={{ fontWeight: 700 }}>Email Address</label>
                <input 
                  type="email" 
                  id="profile-email" 
                  className="form-control" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled
                  style={{ backgroundColor: 'var(--bg-main)', cursor: 'not-allowed', opacity: 0.8 }}
                />
              </div>
            </div>
            
            <div className="form-group" style={{ marginTop: 15 }}>
              <label className="form-label" htmlFor="profile-phone" style={{ fontWeight: 700 }}>Phone Number</label>
              <input 
                type="text" 
                id="profile-phone" 
                className="form-control" 
                value={phone}
                maxLength="10"
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setPhone(val);
                }}
                required
              />
            </div>
            
            <div className="form-group" style={{ marginTop: 15 }}>
              <label className="form-label" htmlFor="profile-address" style={{ fontWeight: 700 }}>Home Address</label>
              <textarea 
                id="profile-address" 
                className="form-control" 
                style={{ resize: 'vertical', minHeight: 80 }} 
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              ></textarea>
            </div>
            
            <div style={{ marginTop: 30, textAlign: 'right' }}>
              <button type="submit" className="btn btn-premium-success" disabled={profileLoading} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                {profileLoading ? 'Saving changes...' : '💾 Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* CHANGE PASSWORD DIALOG MODAL */}
      <div className={`modal-overlay ${showPassModal ? 'active' : ''}`}>
        <div className="modal-content">
          <div className="modal-header">
            <h3 className="modal-title">🔒 Update Password</h3>
            <button className="modal-close" onClick={() => setShowPassModal(false)}>&times;</button>
          </div>
          <form onSubmit={handlePasswordSubmit}>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label" htmlFor="pass-current">Current Password</label>
                <input 
                  type="password" 
                  id="pass-current" 
                  className="form-control" 
                  placeholder="Enter current password" 
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="pass-new">New Password</label>
                <input 
                  type="password" 
                  id="pass-new" 
                  className="form-control" 
                  placeholder="Exactly 5 characters" 
                  value={newPassword}
                  maxLength="5"
                  onChange={(e) => setNewPassword(e.target.value)}
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="pass-confirm">Confirm New Password</label>
                <input 
                  type="password" 
                  id="pass-confirm" 
                  className="form-control" 
                  placeholder="Re-enter new password" 
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required 
                />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowPassModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={passLoading}>
                {passLoading ? 'Saving...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
