import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const Navigation = ({ activeTab, setActiveTab }) => {
  const { user, logout, notifications, unreadCount, simulatedDate, updateSimulatedDate, markNotificationRead, markAllNotificationsRead, updateProfile, showToast } = useAuth();
  const { theme, toggleTheme } = useTheme();
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isEmailOpen, setIsEmailOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  const toggleMobileSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };


  const handleTabClick = (e, tab) => {
    if (e && e.preventDefault) {
      e.preventDefault();
    }
    setActiveTab(tab);
    setIsSidebarOpen(false); // Close sidebar on mobile
  };

  // Define tab navigation elements
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    ...(user && user.role === 'librarian' ? [] : [{ id: 'catalog', label: 'Book Catalog', icon: '📚' }]),
    ...(user && (user.role === 'admin' || user.role === 'librarian') ? [{ id: 'members', label: 'User Directory', icon: '👥' }] : []),
    { id: 'profile', label: 'My Profile', icon: '👤' }
  ];

  // Admin and Librarian directories (Member directory option completely removed for admin and librarian)
  const hasSettings = user && user.role === 'admin';

  return (
    <>
      {/* 1. SIDEBAR */}
      <aside className={`sidebar ${isSidebarOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="premium-logo-container sidebar-logo-adjust">
            <svg 
              className="premium-logo-svg" 
              width="28" 
              height="28" 
              viewBox="0 0 24 24" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="gold-grad-sb" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff9d6" />
                  <stop offset="50%" stopColor="#ffd700" />
                  <stop offset="100%" stopColor="#c79c1e" />
                </linearGradient>
              </defs>
              <path 
                d="M4 9L7.5 12.5L12 7L16.5 12.5L20 9L18.5 16.5L5.5 16.5L4 9Z" 
                fill="url(#gold-grad-sb)" 
              />
              <path 
                d="M3 20.5C7.5 19 12 19 12 19C12 19 16.5 19 21 20.5V17C16.5 15.5 12 15.5 12 15.5C12 15.5 7.5 15.5 3 17V20.5Z" 
                fill="url(#gold-grad-sb)" 
              />
              <path 
                d="M12 15.5V19" 
                stroke="#090d16" 
                strokeWidth="1.5" 
                strokeLinecap="round"
              />
            </svg>
            <span className="brand-text">Apex Library</span>
          </div>
        </div>
        
        <ul className="sidebar-menu">
          {menuItems.map((item) => (
            <li key={item.id}>
              <a 
                href="#"
                className={`sidebar-nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={(e) => handleTabClick(e, item.id)}
              >
                <span>{item.icon}</span> {item.label}
              </a>
            </li>
          ))}

          {hasSettings && (
            <li>
              <a 
                href="#"
                className={`sidebar-nav-item ${activeTab === 'settings' ? 'active' : ''}`}
                onClick={(e) => handleTabClick(e, 'settings')}
              >
                <span>⚙️</span> System Settings
              </a>
            </li>
          )}

          <li>
            <a 
              href="#" 
              className="sidebar-nav-item logout-item" 
              onClick={(e) => { e.preventDefault(); logout(); }}
            >
              <span>🚪</span> Logout
            </a>
          </li>
        </ul>
        
        {user && (
          <div className="sidebar-user">
            <div className="user-avatar-small">
              {user.avatar ? (
                <img src={user.avatar} alt="User Avatar" />
              ) : (
                user.name.charAt(0).toUpperCase()
              )}
            </div>
            <div className="user-details">
              <span className="user-name-label">{user.name}</span>
              <span className="user-role-label">{user.role}</span>
            </div>
          </div>
        )}
      </aside>

      {/* 2. GLOBAL MAIN HEADER */}
      <header className="main-header" style={{ backgroundColor: '#090d16', borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
        <div className="header-search" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="mobile-header-toggle" onClick={toggleMobileSidebar} style={{ color: 'white' }}>
            ☰
          </button>
          {user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, position: 'relative' }}>
              <div 
                onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                className="header-avatar-trigger"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  backgroundColor: '#3b82f6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  overflow: 'hidden',
                  flexShrink: 0,
                  cursor: 'pointer'
                }}
                title="Profile Menu"
              >
                {user.avatar ? (
                  <img src={user.avatar} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '60%', height: '60%' }}>
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                )}
              </div>
              
              {/* Dropdown Menu */}
              {isProfileDropdownOpen && (
                <div className="header-profile-dropdown">
                  <button onClick={(e) => { handleTabClick(e, 'profile'); setIsProfileDropdownOpen(false); }} className="header-profile-dropdown-item">
                    👤 My Profile
                  </button>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                <span style={{ fontWeight: 700, fontSize: 13, color: '#f1f5f9' }}>
                  Hi, {user.role === 'admin' ? 'Admin' : user.role === 'librarian' ? 'Librarian' : 'Member'}
                </span>
                <span style={{ fontSize: 11, fontWeight: 600, color: '#f1f5f9' }}>
                  {user.name}
                </span>
                <span style={{ fontSize: 10, color: '#94a3b8' }}>
                  {user.email}
                </span>
              </div>
            </div>
          )}
 
          <div style={{ height: 24, width: 1, backgroundColor: 'rgba(255, 255, 255, 0.15)' }}></div>
 
          <div>
            <h2 className="font-bold" style={{ fontSize: 18, color: '#f1f5f9', margin: 0 }}>
              {activeTab === 'dashboard' && 'Library Overview'}
              {activeTab === 'catalog' && 'Book Catalog'}
              {activeTab === 'loans' && 'Transaction Ledger'}
              {activeTab === 'reservations' && 'Book Hold Queue'}
              {activeTab === 'members' && 'Member Management'}
              {activeTab === 'settings' && 'System Dashboard Settings'}
              {activeTab === 'profile' && 'My Profile'}
            </h2>
          </div>
        </div>
        
        <div className="header-actions">
          {/* Simulated System Date Picker */}
          <div className="date-simulator">
            <label htmlFor="settings-simulated-date">Simulated Date:</label>
            <input 
              type="date" 
              id="settings-simulated-date" 
              value={simulatedDate} 
              onChange={(e) => updateSimulatedDate(e.target.value)}
            />
          </div>

          {/* Theme Switcher Toggle */}
          <button 
            className="btn btn-secondary btn-sm theme-toggle" 
            onClick={toggleTheme}
            style={{ fontWeight: 600 }}
          >
            {theme === 'light' ? '🌙 Dark Mode' : '☀️ Light Mode'}
          </button>
        </div>
      </header>

      {/* 3. SIMULATED EMAIL INBOX Alerts Drawer */}
      <div className={`email-drawer ${isEmailOpen ? 'active' : ''}`}>
        <div className="email-drawer-header">
          <h3 className="font-bold" style={{ fontSize: 18 }}>📬 Inbox Alerts Drawer</h3>
          <button className="modal-close" onClick={() => setIsEmailOpen(false)}>&times;</button>
        </div>
        <div className="email-drawer-body">
          {notifications.length > 0 && (
            <button 
              className="btn btn-secondary btn-sm w-100" 
              onClick={markAllNotificationsRead}
              style={{ marginBottom: 12 }}
            >
              ✓ Mark All Read
            </button>
          )}

          {notifications.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
              <span style={{ fontSize: 32 }}>📧</span>
              <p style={{ marginTop: 8, fontSize: 13, fontWeight: 500 }}>No simulated alerts or notification logs available.</p>
            </div>
          ) : (
            notifications.map((item) => (
              <div 
                key={item._id} 
                className={`email-item ${!item.readStatus ? 'unread' : ''}`}
                onClick={() => markNotificationRead(item._id)}
              >
                <div className="email-subject">{item.subject}</div>
                <div className="email-meta">{new Date(item.date).toLocaleString()}</div>
                <div className="email-message">{item.message}</div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Floating Trigger Email Button */}
      {user && (
        <button 
          className="floating-email-btn" 
          onClick={() => setIsEmailOpen(!isEmailOpen)}
          style={{ display: 'flex' }}
        >
          📧
          {unreadCount > 0 && (
            <span className="email-badge">{unreadCount}</span>
          )}
        </button>
      )}
    </>
  );
};
