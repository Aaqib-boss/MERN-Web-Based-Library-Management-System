import React, { createContext, useContext, useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';

const AuthContext = createContext();

const API_BASE_URL = 'https://mern-web-based-library-management-system.onrender.com/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  
  // Date simulator state (YYYY-MM-DD format)
  const [simulatedDate, setSimulatedDate] = useState(() => {
    const saved = localStorage.getItem('simulatedDate');
    if (saved) return saved;
    return new Date().toISOString().split('T')[0];
  });

  // Toast Notifications list for in-app alert feedback
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const [settings, setSettings] = useState({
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
      { id: 'lockout', key: 'isBruteForceLimiterEnabled', name: 'Enforce Brute-Force Password Lockout', description: 'Automatically lock accounts for 15 minutes after 5 consecutive failed login attempts.', enabled: true, isSystem: true },
      { id: 'loan_limit', key: 'isLoanLimitEnforced', name: 'Enforce Member Book Loan Limits', description: 'Strictly prevent checkout transactions if a member has reached the maximum active loan capacity.', enabled: true, isSystem: true },
      { id: 'reviews', key: 'isReviewsEnabled', name: 'Book Ratings & Reviews', description: 'Allow library members to rate and review books from the catalog.', enabled: true, isSystem: false },
      { id: 'ebooks', key: 'isEbooksEnabled', name: 'Digital eBook Previews', description: 'Allow library members to view digital previews of book chapters.', enabled: true, isSystem: false },
      { id: 'rooms', key: 'isRoomsEnabled', name: 'Study Room booking', description: 'Allow library members to book study spaces and computer desks online.', enabled: true, isSystem: false },
      { id: 'fines', key: 'isFinesEnabled', name: 'Online Late Fee Payment', description: 'Allow members to pay off accumulated fines using simulated payment cards.', enabled: true, isSystem: false }
    ]
  });

  const fetchSettings = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/system/settings`);
      const data = await res.json();
      if (data.success) {
        setSettings(data.settings);
      }
    } catch (err) {
      console.error('Error fetching global settings:', err);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [token]);

  // Prepend Auth headers
  const getAuthHeaders = () => {
    return {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    };
  };

  // Check Token expirations on startup and intervals
  useEffect(() => {
    const checkTokenExpiry = () => {
      if (token) {
        try {
          const decoded = jwtDecode(token);
          const currentTime = Date.now() / 1000;
          
          if (decoded.exp < currentTime) {
            // Token expired
            logout();
            showToast('Session expired. Please log in again.', 'info');
          } else {
            // Set User from token cache
            if (!user) {
              const savedUser = localStorage.getItem('user');
              if (savedUser) {
                setUser(JSON.parse(savedUser));
              }
              // Fetch fresh profile to sync database (including avatars)
              fetchProfile();
            }
          }
        } catch (e) {
          logout();
        }
      }
      setLoading(false);
    };

    checkTokenExpiry();
    
    // Check every 30 seconds for session timeout
    const interval = setInterval(checkTokenExpiry, 30000);
    return () => clearInterval(interval);
  }, [token]);

  // Synchronize notifications if logged in
  useEffect(() => {
    if (token && user) {
      fetchNotifications();
      // Poll notifications every 10 seconds for real-time inbox simulation
      const interval = setInterval(fetchNotifications, 10000);
      return () => clearInterval(interval);
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [token, user]);

  // Fetch logged in profile
  const fetchProfile = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/members/profile`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        localStorage.setItem('user', JSON.stringify(data.user));
      } else {
        logout();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Login handler
  const login = async (email, password, expectedRole) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, expectedRole })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Login failed');
      }

      if (data.require2FA) {
        return { require2FA: true, tempToken: data.tempToken, code: data.code };
      }

      // Standard login
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      showToast(`Welcome back, ${data.user.name}!`, 'success');
      return { success: true, user: data.user };
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  // Verify 2FA
  const verify2FA = async (otpCode, tempToken) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/verify-2fa`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otpCode, tempToken })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Invalid OTP');
      }

      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      showToast(`Welcome back, ${data.user.name}! (Authenticated)`, 'success');
      return { success: true, user: data.user };
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  // Register Member/Staff
  const register = async (name, email, password, phone, address, role = 'member') => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, phone, address, role })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      if (data.pendingApproval) {
        showToast('Registration submitted! Pending administrator approval.', 'info');
        return { success: true, pendingApproval: true };
      }

      showToast('Registration successful! Please sign in with your email and password.', 'success');
      return { success: true };
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  // Logout
  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    showToast('Logged out successfully', 'info');
  };

  // Forgot password
  const forgotPassword = async (email) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Request failed');
      }

      showToast('OTP code sent to your simulated email alerts drawer!', 'success');
      return { success: true, userId: data.userId, code: data.code };
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  // Reset password
  const resetPassword = async (userId, code, password) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, code, password })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Password update failed');
      }

      showToast('Password updated successfully! You can now log in.', 'success');
      return { success: true };
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  // Update Profile
  const updateProfile = async (profileData) => {
    try {
      const res = await fetch(`${API_BASE_URL}/members/profile`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(profileData)
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Profile save failed');
      }

      setUser(data.user);
      localStorage.setItem('user', JSON.stringify(data.user));
      showToast('Profile changes saved successfully', 'success');
      return { success: true };
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  // Change password
  const changePassword = async (currentPassword, newPassword) => {
    try {
      const res = await fetch(`${API_BASE_URL}/members/profile/password`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ currentPassword, newPassword })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Password change failed');
      }

      showToast('Password updated successfully', 'success');
      return { success: true };
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  // Fetch Alerts/Notifications
  const fetchNotifications = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/notifications`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success) {
        setNotifications(data.notifications);
        const unread = data.notifications.filter(n => !n.readStatus).length;
        setUnreadCount(unread);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  // Mark notification read
  const markNotificationRead = async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/notifications/${id}/read`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success) {
        setNotifications(prev =>
          prev.map(n => (n._id === id ? { ...n, readStatus: true } : n))
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Mark all notifications read
  const markAllNotificationsRead = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/notifications/read-all`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success) {
        setNotifications(prev => prev.map(n => ({ ...n, readStatus: true })));
        setUnreadCount(0);
        showToast('All notifications marked as read', 'success');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Change simulated date
  const updateSimulatedDate = (dateString) => {
    setSimulatedDate(dateString);
    localStorage.setItem('simulatedDate', dateString);
    showToast(`System simulated date updated to ${dateString}`, 'info');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        notifications,
        unreadCount,
        simulatedDate,
        toasts,
        showToast,
        getAuthHeaders,
        login,
        verify2FA,
        register,
        logout,
        forgotPassword,
        resetPassword,
        updateProfile,
        changePassword,
        fetchNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        updateSimulatedDate,
        API_BASE_URL,
        settings,
        setSettings,
        fetchSettings
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
