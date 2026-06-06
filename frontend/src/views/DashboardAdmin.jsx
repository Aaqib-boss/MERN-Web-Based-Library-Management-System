import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';

export const DashboardAdmin = () => {
  const { getAuthHeaders, API_BASE_URL, showToast } = useAuth();
  
  // Dashboard Analytics States
  const [metrics, setMetrics] = useState({
    totalBooks: 0,
    registeredMembers: 0,
    issuedBooks: 0,
    overdueBooks: 0,
    availabilityRatio: 0
  });
  const [genreData, setGenreData] = useState([]);
  const [recentBooks, setRecentBooks] = useState([]);
  
  // System Utility States
  const [auditLogs, setAuditLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [showLogsModal, setShowLogsModal] = useState(false);

  // Member Management States
  const [members, setMembers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [membersLoading, setMembersLoading] = useState(false);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [directoryTab, setDirectoryTab] = useState('active'); // 'active', 'pending'
  
  // Add User Form States
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserAddress, setNewUserAddress] = useState('');
  const [newUserRole, setNewUserRole] = useState('member');
  const [addUserLoading, setAddUserLoading] = useState(false);

  // Digital Card States
  const [selectedMemberForCard, setSelectedMemberForCard] = useState(null);
  const [showCardModal, setShowCardModal] = useState(false);

  const handleOpenCard = (member) => {
    setSelectedMemberForCard(member);
    setShowCardModal(true);
  };

  const handleOpenAddUserModal = () => {
    setNewUserName('');
    setNewUserEmail('');
    setNewUserPassword('');
    setNewUserPhone('');
    setNewUserAddress('');
    setNewUserRole('member');
    setShowAddUserModal(true);
  };

  const handleCloseAddUserModal = () => {
    setShowAddUserModal(false);
    setNewUserName('');
    setNewUserEmail('');
    setNewUserPassword('');
    setNewUserPhone('');
    setNewUserAddress('');
    setNewUserRole('member');
  };

  // Fetch Dashboard analytics and members list on load
  useEffect(() => {
    fetchDashboardData();
    fetchMembersData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/dashboard`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success) {
        setMetrics(data.metrics);
        setGenreData(data.genreData);
        setRecentBooks(data.recentBooks);
      }
    } catch (err) {
      console.error(err);
      showToast('Error loading dashboard analytics', 'error');
    }
  };

  const fetchMembersData = async () => {
    setMembersLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/members?search=${searchQuery}`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success) {
        setMembers(data.members);
      }
    } catch (err) {
      console.error(err);
      showToast('Error loading members directory', 'error');
    } finally {
      setMembersLoading(false);
    }
  };

  const isFirstRender = useRef(true);

  // Trigger search on input change
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const delayDebounceFn = setTimeout(() => {
      fetchMembersData();
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  // Approve Librarian/Staff request
  const handleApproveLibrarian = async (memberId, name) => {
    try {
      const res = await fetch(`${API_BASE_URL}/members/${memberId}/approve`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Approved staff account for "${name}"!`, 'success');
        fetchMembersData();
        fetchDashboardData();
      } else {
        showToast(data.message || 'Failed to approve request', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error approving request', 'error');
    }
  };

  // Reject/Delete Librarian/Staff request
  const handleRejectLibrarian = async (memberId, name) => {
    if (!window.confirm(`Reject and delete staff registration request from "${name}"?`)) return;
    try {
      const res = await fetch(`${API_BASE_URL}/members/${memberId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Rejected and deleted staff application from "${name}"`, 'info');
        fetchMembersData();
      } else {
        showToast(data.message || 'Failed to reject request', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error rejecting application', 'error');
    }
  };

  // Toggle user block/unblock status
  const handleToggleBlock = async (memberId, currentStatus) => {
    const nextStatus = currentStatus === 'blocked' ? 'active' : 'blocked';
    try {
      const res = await fetch(`${API_BASE_URL}/members/${memberId}/status`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Account status updated to ${nextStatus}!`, 'success');
        fetchMembersData();
      } else {
        showToast(data.message || 'Error updating status', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to update status', 'error');
    }
  };

  // Delete user
  const handleDeleteUser = async (memberId, name) => {
    if (!window.confirm(`Are you sure you want to permanently delete user "${name}"?`)) return;
    try {
      const res = await fetch(`${API_BASE_URL}/members/${memberId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`User "${name}" deleted successfully`, 'success');
        fetchMembersData();
        fetchDashboardData();
      } else {
        showToast(data.message || 'Failed to delete user', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error deleting user', 'error');
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const csvRows = [
      ['User ID', 'Name', 'Email', 'Phone', 'Role', 'Status', 'Join Date']
    ];
    const activeDir = members.filter(m => m.status !== 'pending');
    activeDir.forEach(m => {
      csvRows.push([
        m._id,
        m.name,
        m.email,
        m.phone,
        m.role,
        m.status,
        new Date(m.joinDate).toLocaleDateString()
      ]);
    });
    const csvContent = "data:text/csv;charset=utf-8," 
      + csvRows.map(e => e.map(val => `"${val}"`).join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `apex_library_user_directory_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('User directory CSV list exported!', 'success');
  };

  // Print list
  const handlePrintDirectory = () => {
    window.print();
  };

  // Google QR Code generator API URL
  const getQRCodeUrl = (memberId) => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${memberId}`;
  };

  // Add User submit handler
  const handleAddUserSubmit = async (e) => {
    e.preventDefault();
    if (newUserName.trim() === '' || newUserEmail.trim() === '' || newUserPassword.trim() === '' || newUserPhone.trim() === '' || newUserAddress.trim() === '') {
      showToast('Please fill all fields', 'error');
      return;
    }
    if (newUserPhone.length !== 10) {
      showToast('Phone number must be exactly 10 digits', 'error');
      return;
    }
    if (newUserPassword.length !== 5) {
      showToast('Password must be exactly 5 characters', 'error');
      return;
    }
    setAddUserLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/members`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          name: newUserName,
          email: newUserEmail,
          password: newUserPassword,
          phone: newUserPhone,
          address: newUserAddress,
          role: newUserRole
        })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`User "${newUserName}" successfully created!`, 'success');
        handleCloseAddUserModal();
        fetchMembersData();
        fetchDashboardData();
      } else {
        showToast(data.message || 'Error creating user', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to create user', 'error');
    } finally {
      setAddUserLoading(false);
    }
  };

  // Fetch system audit logs
  const handleOpenLogs = async () => {
    setShowLogsModal(true);
    setLogsLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/system/logs`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success) {
        setAuditLogs(data.logs);
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to load system logs', 'error');
    } finally {
      setLogsLoading(false);
    }
  };

  // Delete single audit log
  const handleDeleteLog = async (logId) => {
    if (!window.confirm('Are you sure you want to delete this log entry?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/system/logs/${logId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || 'Log entry deleted successfully', 'success');
        setAuditLogs(prev => prev.filter(log => log._id !== logId));
      } else {
        showToast(data.message || 'Failed to delete log entry', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error deleting log entry', 'error');
    }
  };

  // Clear all audit logs
  const handleClearLogs = async () => {
    if (!window.confirm('WARNING: Are you sure you want to permanently clear all audit compliance logs? This cannot be undone.')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/system/logs`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || 'All logs cleared successfully', 'success');
        setAuditLogs([]);
      } else {
        showToast(data.message || 'Failed to clear logs', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error clearing logs', 'error');
    }
  };

  // Reset default mock audit logs
  const handleResetLogs = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/system/logs/reset`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || 'Logs reset to mock records successfully', 'success');
        // Re-fetch to display the newly seeded logs
        const logsRes = await fetch(`${API_BASE_URL}/system/logs`, {
          headers: getAuthHeaders()
        });
        const logsData = await logsRes.json();
        if (logsData.success) {
          setAuditLogs(logsData.logs);
        }
      } else {
        showToast(data.message || 'Failed to reset mock logs', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error resetting mock logs', 'error');
    }
  };

  // Backup data triggers JSON download
  const handleGenerateBackup = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/system/backup`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success) {
        // Trigger file download of backupData
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data.backupData, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href",     dataStr);
        downloadAnchor.setAttribute("download",  data.filename);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        showToast('System database backup JSON file exported!', 'success');
      }
    } catch (err) {
      console.error(err);
      showToast('Error generating backup files', 'error');
    }
  };

  // Restore data from file upload
  const handleRestoreBackup = (e) => {
    const fileReader = new FileReader();
    const uploadedFile = e.target.files[0];
    if (!uploadedFile) return;

    fileReader.onload = async (event) => {
      try {
        const backupData = JSON.parse(event.target.result);
        const res = await fetch(`${API_BASE_URL}/system/restore`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ backupData })
        });
        const data = await res.json();

        if (res.ok) {
          showToast(data.message, 'success');
          // Re-load all dashboard views
          fetchDashboardData();
          fetchMembersData();
        } else {
          showToast(data.message || 'Error restoring database', 'error');
        }
      } catch (err) {
        showToast('Invalid backup JSON payload file format', 'error');
      }
    };
    fileReader.readAsText(uploadedFile);
    e.target.value = '';
  };

  const getActionBadge = (action) => {
    const successActions = ['USER_LOGIN', 'LOGIN_SUCCESS_2FA', 'LOAN_ISSUE', 'LOAN_RETURN', 'LOAN_FINE_PAY', 'LIBRARIAN_APPROVE', 'MEMBER_UNBLOCK'];
    const infoActions = ['BOOK_ADD', 'BOOK_UPDATE', 'PROFILE_UPDATE', 'PASSWORD_CHANGE', 'PASSWORD_RESET_SUCCESS', 'RESERVE_PLACE', 'RESERVE_CANCEL', 'MEMBER_CREATE'];
    const warningActions = ['LOGIN_2FA_SENT', 'LIBRARIAN_REGISTER_REQUEST', 'FORGOT_PASSWORD_REQUEST', 'MEMBER_BLOCK', 'SYSTEM_SETTINGS_UPDATE', 'SYSTEM_BACKUP'];
    const dangerActions = ['BOOK_DELETE', 'MEMBER_DELETE', 'USER_DELETE', 'SYSTEM_RESTORE', 'SYSTEM_LOGS_CLEAR'];
    const primaryActions = ['USER_REGISTER'];

    if (successActions.includes(action)) return 'badge-success';
    if (infoActions.includes(action)) return 'badge-info';
    if (warningActions.includes(action)) return 'badge-warning';
    if (dangerActions.includes(action)) return 'badge-danger';
    if (primaryActions.includes(action)) return 'badge-primary';
    return 'badge-secondary';
  };

  const getRowLeftBorder = (action) => {
    const successActions = ['USER_LOGIN', 'LOGIN_SUCCESS_2FA', 'LOAN_ISSUE', 'LOAN_RETURN', 'LOAN_FINE_PAY', 'LIBRARIAN_APPROVE', 'MEMBER_UNBLOCK'];
    const infoActions = ['BOOK_ADD', 'BOOK_UPDATE', 'PROFILE_UPDATE', 'PASSWORD_CHANGE', 'PASSWORD_RESET_SUCCESS', 'RESERVE_PLACE', 'RESERVE_CANCEL', 'MEMBER_CREATE'];
    const warningActions = ['LOGIN_2FA_SENT', 'LIBRARIAN_REGISTER_REQUEST', 'FORGOT_PASSWORD_REQUEST', 'MEMBER_BLOCK', 'SYSTEM_SETTINGS_UPDATE', 'SYSTEM_BACKUP'];
    const dangerActions = ['BOOK_DELETE', 'MEMBER_DELETE', 'USER_DELETE', 'SYSTEM_RESTORE', 'SYSTEM_LOGS_CLEAR'];
    const primaryActions = ['USER_REGISTER'];

    if (successActions.includes(action)) return '4px solid var(--success)';
    if (infoActions.includes(action)) return '4px solid var(--info)';
    if (warningActions.includes(action)) return '4px solid var(--warning)';
    if (dangerActions.includes(action)) return '4px solid var(--danger)';
    if (primaryActions.includes(action)) return '4px solid var(--primary)';
    return '4px solid var(--border-color)';
  };

  const getAvatarGradient = (name) => {
    if (!name) return 'linear-gradient(135deg, #6366f1 0%, #3b82f6 100%)';
    const charCode = name.charCodeAt(0) || 0;
    const gradients = [
      'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)', // Indigo to purple
      'linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)', // Blue to cyan
      'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)', // Emerald to blue
      'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)', // Amber to red
      'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)', // Pink to violet
    ];
    return gradients[charCode % gradients.length];
  };

  const pendingRequestsCount = members.filter(m => m.role === 'librarian' && m.status === 'pending').length;

  const displayedMembers = members.filter(m => {
    if (directoryTab === 'pending') {
      return m.role === 'librarian' && m.status === 'pending';
    } else {
      return m.status !== 'pending';
    }
  });

  return (
    <div className="tab-panel">
      {/* 1. METRICS COUNTERS */}
      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-icon stat-icon-blue">📚</div>
          <div className="stat-details">
            <span className="stat-label">Total Books</span>
            <span className="stat-number">{metrics.totalBooks}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon stat-icon-green">👥</div>
          <div className="stat-details">
            <span className="stat-label">Subscribers</span>
            <span className="stat-number">{metrics.registeredMembers}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon stat-icon-yellow">🔄</div>
          <div className="stat-details">
            <span className="stat-label">Active Loans</span>
            <span className="stat-number">{metrics.issuedBooks}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon stat-icon-red">⚠</div>
          <div className="stat-details">
            <span className="stat-label">Overdue Fines</span>
            <span className="stat-number">{metrics.overdueBooks}</span>
          </div>
        </div>
      </div>

      {/* 2. ANALYTICS CHARTS SPLIT */}
      <div className="analytics-grid">
        {/* Genre stock distribution bar chart */}
        <section className="panel-card">
          <div className="panel-header">
            <h3 className="panel-title">Genre Stock Distribution</h3>
          </div>
          <div className="chart-container">
            {genreData.length === 0 ? (
              <p className="text-muted" style={{ fontSize: 13 }}>No stock data available.</p>
            ) : (
              genreData.map((item, idx) => {
                // Find relative width percentage against max value
                const maxStock = Math.max(...genreData.map(g => g.stock), 1);
                const percent = Math.round((item.stock / maxStock) * 100);
                return (
                  <div className="chart-bar-row" key={idx}>
                    <span className="chart-bar-label">{item.genre}</span>
                    <div className="chart-bar-outer">
                      <div className="chart-bar-inner" style={{ width: `${percent}%` }}></div>
                    </div>
                    <span className="chart-bar-value">{item.stock}</span>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Circular progress stock availability ratio */}
        <section className="panel-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div className="panel-header" style={{ alignSelf: 'stretch' }}>
            <h3 className="panel-title">Availability Ratio</h3>
          </div>
          <div className="circle-progress-wrapper">
            <div className="progress-ring">
              <svg className="progress-ring-svg" width="150" height="150">
                <circle className="progress-ring-circle-bg" cx="75" cy="75" r="60"></circle>
                {/* Circumference of r=60 is ~377 */}
                <circle 
                  className="progress-ring-circle" 
                  cx="75" 
                  cy="75" 
                  r="60"
                  style={{
                    strokeDasharray: 377,
                    strokeDashoffset: 377 - (377 * metrics.availabilityRatio) / 100
                  }}
                ></circle>
              </svg>
              <div className="progress-text-overlay">
                <div className="progress-percent">{metrics.availabilityRatio}%</div>
                <div className="progress-label">In Stock</div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 3. MEMBER DIRECTORY TABLE VIEW */}
      <div className="panel-card w-100" style={{ marginBottom: 32 }}>
        <div className="panel-header" style={{ flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h3 className="panel-title">User Directory</h3>
            <p className="page-subtitle" style={{ fontSize: 12 }}>Manage librarians, administrators, and library members</p>
          </div>
          <div className="d-flex gap-sm">
            <button type="button" className="btn btn-premium-success btn-sm" onClick={handleExportCSV}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 4 }}>
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Export CSV
            </button>
            <button type="button" className="btn btn-premium-info btn-sm" onClick={handlePrintDirectory}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 4 }}>
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              Print List
            </button>
            <button type="button" className="btn btn-premium-primary btn-sm" onClick={handleOpenAddUserModal}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 4 }}>
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="8.5" cy="7" r="4" />
                <line x1="20" y1="8" x2="20" y2="14" />
                <line x1="23" y1="11" x2="17" y2="11" />
              </svg>
              Create User
            </button>
          </div>
        </div>

        {/* Filters & Search Toolbar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
          <div className="directory-tabs-group">
            <button 
              type="button" 
              className={`directory-tab-button ${directoryTab === 'active' ? 'active' : ''}`}
              onClick={() => setDirectoryTab('active')}
            >
              <span>👤 Active Directory</span>
            </button>
            <button 
              type="button" 
              className={`directory-tab-button ${directoryTab === 'pending' ? 'active' : ''}`}
              onClick={() => setDirectoryTab('pending')}
            >
              <span>⏳ Staff Requests</span>
              {pendingRequestsCount > 0 && (
                <span className="badge-notification-count" style={{ background: 'var(--danger)', color: 'white', padding: '1px 6px', borderRadius: '10px', fontSize: '10px', fontWeight: 700, marginLeft: 6 }}>
                  {pendingRequestsCount}
                </span>
              )}
            </button>
          </div>

          <div className="search-input-wrapper">
            <input 
              type="text" 
              className="form-control" 
              placeholder="Search by name, email, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <svg 
              className="search-icon-svg" 
              width="16" 
              height="16" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2.5" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
        </div>

        {/* Directory List Container */}
        {membersLoading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', minHeight: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', width: '100%' }}>
            <div className="skeleton" style={{ height: 200, width: '100%', borderRadius: 12 }}></div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="custom-table table-user-info">
              <thead>
                {directoryTab === 'pending' ? (
                  <tr>
                    <th style={{ width: '15%' }}>User ID</th>
                    <th style={{ width: '25%' }}>Applicant</th>
                    <th style={{ width: '20%' }}>Phone</th>
                    <th style={{ width: '15%' }}>Applied Role</th>
                    <th style={{ width: '15%' }}>Address</th>
                    <th style={{ width: '10%', textAlign: 'center' }} className="no-print">Actions</th>
                  </tr>
                ) : (
                  <tr>
                    <th style={{ width: '15%' }}>User ID</th>
                    <th style={{ width: '25%' }}>User</th>
                    <th style={{ width: '20%' }}>Phone</th>
                    <th style={{ width: '15%' }}>Role</th>
                    <th style={{ width: '15%' }}>Status / Fines</th>
                    <th style={{ width: '10%', textAlign: 'center' }} className="no-print">Actions</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {displayedMembers.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                      No users found matching current filters.
                    </td>
                  </tr>
                ) : (
                  displayedMembers.map((m) => (
                    <tr key={m._id}>
                      <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{m._id}</td>
                      <td>
                        <div className="table-user-info">
                          {m.avatar ? (
                            <img src={m.avatar} alt={m.name} style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }} />
                          ) : (
                            <div className="user-avatar" style={{ width: 34, height: 34, borderRadius: '50%', background: getAvatarGradient(m.name), color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 }}>
                              {m.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 600 }}>{m.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>{m.phone}</td>
                      <td>
                        <span className={`badge ${m.role === 'admin' ? 'badge-danger' : m.role === 'librarian' ? 'badge-primary' : 'badge-secondary'}`}>
                          {m.role === 'admin' ? 'Admin' : m.role === 'librarian' ? 'Staff' : 'Member'}
                        </span>
                      </td>
                      <td>
                        {directoryTab === 'pending' ? (
                          m.address
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <span className={`badge ${m.status === 'blocked' ? 'badge-danger' : m.status === 'blocked' ? 'badge-danger' : 'badge-success'}`} style={{ alignSelf: 'flex-start' }}>
                              {m.status === 'blocked' ? 'Blocked' : 'Active'}
                            </span>
                            {m.pendingFinesAmount > 0 && (
                              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--danger)' }}>
                                Fines: ${m.pendingFinesAmount.toFixed(2)}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }} className="no-print">
                        {directoryTab === 'pending' ? (
                          <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                            <button 
                              type="button" 
                              className="btn btn-secondary btn-sm" 
                              style={{ padding: '4px 8px', fontSize: 11, background: 'var(--success-light)', color: 'var(--success)', border: 'none' }}
                              onClick={() => handleApproveLibrarian(m._id, m.name)}
                            >
                              ✓ Approve
                            </button>
                            <button 
                              type="button" 
                              className="btn btn-secondary btn-sm" 
                              style={{ padding: '4px 8px', fontSize: 11, background: 'var(--danger-light)', color: 'var(--danger)', border: 'none' }}
                              onClick={() => handleRejectLibrarian(m._id, m.name)}
                            >
                              ❌ Reject
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                            <button 
                              type="button" 
                              className="btn btn-secondary btn-sm" 
                              style={{ padding: '4px 8px', fontSize: 11 }}
                              onClick={() => handleOpenCard(m)}
                              title="Show Digital Membership Card"
                            >
                              🪪 Card
                            </button>
                            {m.role !== 'admin' && (
                              <>
                                <button 
                                  type="button" 
                                  className={`btn btn-sm ${m.status === 'blocked' ? 'btn-success' : 'btn-warning'}`}
                                  style={{ padding: '4px 8px', fontSize: 11 }}
                                  onClick={() => handleToggleBlock(m._id, m.status)}
                                >
                                  {m.status === 'blocked' ? 'Unblock' : 'Block'}
                                </button>
                                <button 
                                  type="button" 
                                  className="btn btn-danger btn-sm" 
                                  style={{ padding: '4px 8px', fontSize: 11 }}
                                  onClick={() => handleDeleteUser(m._id, m.name)}
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL: ADD USER */}
      <div className={`modal-overlay ${showAddUserModal ? 'active' : ''}`}>
        <div className="modal-content">
          <div className="modal-header">
            <h3 className="modal-title">＋ Create New User Account</h3>
            <button type="button" className="modal-close" onClick={handleCloseAddUserModal}>&times;</button>
          </div>
          <form onSubmit={handleAddUserSubmit}>
            <div className="modal-body">
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Full Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={newUserName} 
                  onChange={(e) => setNewUserName(e.target.value)} 
                  required 
                />
              </div>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Email Address</label>
                <input 
                  type="email" 
                  className="form-control" 
                  value={newUserEmail} 
                  onChange={(e) => setNewUserEmail(e.target.value)} 
                  required 
                />
              </div>
              <div className="form-row-2col" style={{ marginBottom: 16 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Password</label>
                  <input 
                    type="password" 
                    className="form-control" 
                    maxLength="5"
                    placeholder="Exactly 5 characters"
                    value={newUserPassword} 
                    onChange={(e) => setNewUserPassword(e.target.value.substring(0, 5))} 
                    required 
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Phone Number</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    maxLength="10"
                    placeholder="Exactly 10 digits"
                    value={newUserPhone} 
                    onChange={(e) => setNewUserPhone(e.target.value.replace(/\D/g, '').substring(0, 10))} 
                    required 
                  />
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Residential Address</label>
                <textarea 
                  className="form-control" 
                  rows="3" 
                  style={{ resize: 'none' }}
                  value={newUserAddress} 
                  onChange={(e) => setNewUserAddress(e.target.value)} 
                  required 
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">System Access Role</label>
                <select 
                  className="form-control" 
                  value={newUserRole} 
                  onChange={(e) => setNewUserRole(e.target.value)}
                >
                  <option value="member">Library Member</option>
                  <option value="librarian">Staff Librarian</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={handleCloseAddUserModal}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={addUserLoading}>
                {addUserLoading ? 'Creating User...' : 'Save User Account'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* MODAL: GENERATE DIGITAL MEMBERSHIP CARD */}
      <div className={`modal-overlay ${showCardModal ? 'active' : ''}`}>
        <div className="modal-content" style={{ maxWidth: 430 }}>
          <div className="modal-header">
            <h3 className="modal-title">🪪 Membership Card</h3>
            <button type="button" className="modal-close" onClick={() => setShowCardModal(false)}>&times;</button>
          </div>
          <div className="modal-body" style={{ display: 'flex', justifyContent: 'center', padding: 30 }}>
            {selectedMemberForCard && (
              <div className="membership-card-frame">
                <div className="card-header">
                  <div className="card-brand">
                    <svg 
                      className="premium-logo-svg" 
                      width="18" 
                      height="18" 
                      viewBox="0 0 24 24" 
                      fill="none" 
                      xmlns="http://www.w3.org/2000/svg"
                      style={{ marginRight: 2 }}
                    >
                      <defs>
                        <linearGradient id="gold-grad-card-admin" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#fff9d6" />
                          <stop offset="50%" stopColor="#ffd700" />
                          <stop offset="100%" stopColor="#c79c1e" />
                        </linearGradient>
                      </defs>
                      <path 
                        d="M4 9L7.5 12.5L12 7L16.5 12.5L20 9L18.5 16.5L5.5 16.5L4 9Z" 
                        fill="url(#gold-grad-card-admin)" 
                      />
                      <path 
                        d="M3 20.5C7.5 19 12 19 12 19C12 19 16.5 19 21 20.5V17C16.5 15.5 12 15.5 12 15.5C12 15.5 7.5 15.5 3 17V20.5Z" 
                        fill="url(#gold-grad-card-admin)" 
                      />
                      <path 
                        d="M12 15.5V19" 
                        stroke="#090d16" 
                        strokeWidth="1.5" 
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="card-title">Apex Library</span>
                  </div>
                  <span className="card-type-label">{selectedMemberForCard.role.toUpperCase()}</span>
                </div>
                
                <div className="card-body">
                  {selectedMemberForCard.avatar ? (
                    <img src={selectedMemberForCard.avatar} className="card-photo" alt="Avatar" />
                  ) : (
                    <div className="card-photo-placeholder">👤</div>
                  )}
                  <div className="card-user-details">
                    <span className="card-user-name">{selectedMemberForCard.name}</span>
                    <span className="card-user-id">ID: {selectedMemberForCard._id}</span>
                    <span className="card-user-join">Joined: {new Date(selectedMemberForCard.joinDate || Date.now()).toLocaleDateString()}</span>
                  </div>
                </div>
                
                <div className="card-footer">
                  <span className="card-footer-auth">ISSUED BY APEX LIBRARY</span>
                  <img src={getQRCodeUrl(selectedMemberForCard._id)} className="card-qr-code" alt="QR Code" />
                </div>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setShowCardModal(false)}>Close</button>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>🖨️ Print Card</button>
          </div>
        </div>
      </div>

      {/* 4. UTILITY CONTROLS: DATA PORTABILITY PANEL */}
      <div className="panel-card w-100 utility-grid">
        <div className="utility-grid-col">
          <h4 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--primary)' }}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Database Backup System
          </h4>
          <p className="text-muted" style={{ fontSize: 13, marginBottom: 20, lineHeight: 1.4 }}>
            Download a full JSON database dump containing books catalog records, loan records, users, and audit compliance logs.
          </p>
          <button className="btn btn-premium-success btn-sm" onClick={handleGenerateBackup}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 4 }}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Generate Backup JSON
          </button>
        </div>
        
        <div className="utility-grid-col">
          <h4 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--secondary)' }}>
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="9" y1="9" x2="15" y2="9" />
              <line x1="9" y1="13" x2="15" y2="13" />
              <line x1="9" y1="17" x2="15" y2="17" />
            </svg>
            System Activity Logs
          </h4>
          <p className="text-muted" style={{ fontSize: 13, marginBottom: 20, lineHeight: 1.4 }}>
            Monitor and manage admin actions, system-wide settings modifications, and security audit logs in real-time.
          </p>
          <button className="btn btn-premium-primary btn-sm" onClick={handleOpenLogs}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 4 }}>
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="9" y1="9" x2="15" y2="9" />
              <line x1="9" y1="13" x2="15" y2="13" />
              <line x1="9" y1="17" x2="15" y2="17" />
            </svg>
            View System Activity Logs
          </button>
        </div>

        <div className="utility-grid-col">
          <h4 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--danger)' }}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Database Restoration Console
          </h4>
          <p className="text-muted" style={{ fontSize: 13, marginBottom: 20, lineHeight: 1.4 }}>
            Upload a valid database backup file (.json) to restore system collections. <br />
            <span className="text-danger" style={{ fontWeight: 600 }}>WARNING: This overrides all active database records!</span>
          </p>
          <label htmlFor="restore-file-input" className="btn btn-danger btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Upload & Restore DB
          </label>
          <input 
            type="file" 
            id="restore-file-input" 
            accept=".json" 
            onChange={handleRestoreBackup} 
            style={{ display: 'none' }}
          />
        </div>
      </div>



      {/* MODAL: SYSTEM AUDIT LOGS */}
      <div className={`modal-overlay ${showLogsModal ? 'active' : ''}`}>
        <div className="modal-content" style={{ maxWidth: 960, width: '95%' }}>
          <div className="modal-header">
            <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--primary)' }}>
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
              System Audit Compliance Logs
            </h3>
            <button className="modal-close" onClick={() => setShowLogsModal(false)}>&times;</button>
          </div>
          <div className="modal-body" style={{ maxHeight: '50vh' }}>
            {logsLoading ? (
              <p style={{ textAlign: 'center', padding: '20px 0' }}>Loading logs...</p>
            ) : auditLogs.length === 0 ? (
              <p className="text-muted" style={{ textAlign: 'center', padding: '20px 0' }}>No activity logged yet.</p>
            ) : (
              <div className="table-responsive">
                <table className="custom-table audit-logs-table" style={{ fontSize: 13 }}>
                  <thead>
                    <tr>
                      <th style={{ width: '20%', minWidth: '150px' }}>Time</th>
                      <th style={{ width: '22%', minWidth: '180px' }}>Actor</th>
                      <th style={{ width: '15%', minWidth: '110px' }}>Action</th>
                      <th style={{ width: '33%', minWidth: '220px' }}>Details</th>
                      <th style={{ width: '10%', minWidth: '80px', textAlign: 'center' }} className="no-print">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log) => (
                      <tr key={log._id}>
                        <td className="log-row-first-cell" style={{ borderLeft: getRowLeftBorder(log.action), whiteSpace: 'nowrap', fontSize: 11 }}>{new Date(log.timestamp).toLocaleString()}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {log.userId?.avatar ? (
                              <img 
                                src={log.userId.avatar} 
                                alt={log.userName} 
                                className="log-actor-avatar-img" 
                              />
                            ) : (
                              <div className="log-actor-avatar" style={{ background: getAvatarGradient(log.userName) }}>
                                {log.userName ? log.userName.charAt(0).toUpperCase() : 'U'}
                              </div>
                            )}
                            <div>
                              <div style={{ fontWeight: 600 }}>{log.userName}</div>
                              <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{log.userEmail}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${getActionBadge(log.action)}`} style={{ fontSize: 10 }}>{log.action}</span>
                        </td>
                        <td style={{ fontSize: 12, lineHeight: 1.4, wordBreak: 'break-word' }}>{log.details}</td>
                        <td style={{ textAlign: 'center' }} className="no-print">
                          <button 
                            type="button"
                            className="btn log-delete-btn" 
                            onClick={() => handleDeleteLog(log._id)}
                            title="Delete Log Record"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="modal-footer" style={{ justifyContent: 'space-between', width: '100%' }}>
            <div className="d-flex gap-sm">
              <button 
                type="button" 
                className="btn btn-premium-primary btn-sm" 
                onClick={handleResetLogs} 
                title="Reset logs to default seeder mock records"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 4 }}>
                  <polyline points="23 4 23 10 17 10" />
                  <polyline points="1 20 1 14 7 14" />
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                </svg>
                Reset Defaults
              </button>
              <button 
                type="button" 
                className="btn btn-premium-danger btn-sm" 
                onClick={handleClearLogs} 
                title="Permanently delete all audit log records"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 4 }}>
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
                Clear All
              </button>
            </div>
            <button type="button" className="btn btn-premium-dark btn-sm" onClick={() => setShowLogsModal(false)}>Close Logs</button>
          </div>
        </div>
      </div>


    </div>
  );
};
