import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { AuthPortal } from './views/AuthPortal';
import { Navigation } from './components/Navigation';
import { Footer } from './components/Footer';
import { PortalHeader } from './components/PortalHeader';
import { DashboardAdmin } from './views/DashboardAdmin';
import { DashboardLibrarian } from './views/DashboardLibrarian';
import { DashboardMember } from './views/DashboardMember';
import { ProfileView } from './views/ProfileView';

export default function App() {
  const { user, token, loading, toasts, getAuthHeaders, API_BASE_URL, showToast, settings, setSettings, fetchSettings } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('profile');
  const [newFeatureName, setNewFeatureName] = useState('');
  const [newFeatureDesc, setNewFeatureDesc] = useState('');
  const [newFeatureType, setNewFeatureType] = useState('custom');



  // Adjust active tabs on role changes to avoid unauthorized tabs and reset to dashboard on logout
  useEffect(() => {
    if (user) {
      if (user.role !== 'admin' && user.role !== 'librarian' && activeTab === 'members') {
        setActiveTab('dashboard');
      }
      if (user.role === 'librarian' && activeTab === 'catalog') {
        setActiveTab('dashboard');
      }
      if (user.role !== 'admin' && activeTab === 'settings') {
        setActiveTab('dashboard');
      }
    } else {
      setActiveTab('dashboard');
    }
  }, [user, activeTab]);

  // Scroll to top of the page on tab/page changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  const handleSettingsSubmit = async (e) => {
    e.preventDefault();
    setSettingsLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/system/settings`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(settings)
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Global system settings saved successfully!', 'success');
        fetchSettings(); // Refresh settings globally in AuthContext
      } else {
        showToast(data.message || 'Failed to save settings', 'error');
      }
    } catch (err) {
      showToast('Error saving system settings', 'error');
    } finally {
      setSettingsLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: 'var(--bg-main)', color: 'var(--text-main)' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="skeleton" style={{ width: 80, height: 80, borderRadius: '50%', margin: '0 auto 16px auto' }}></div>
          <h3>Loading Apex Database Portal...</h3>
        </div>
      </div>
    );
  }

  // If logged out, render AuthPortal split screen directly
  if (!token || !user) {
    return (
      <>
        <PortalHeader />
        <div className="auth-portal-container">
          <AuthPortal />
          <Footer />
          {/* Render Global Toasts */}
          <div className="toast-container">
            {toasts.map((toast) => (
              <div key={toast.id} className={`toast ${toast.type}`}>
                <span>{toast.type === 'success' ? '✓' : toast.type === 'error' ? '❌' : 'ℹ️'}</span>
                <span>{toast.message}</span>
              </div>
            ))}
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="app-container">
      {/* GLOBAL HEADERS & SIDEBARS */}
      <Navigation activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* MAIN CONTAINER */}
      <main className="main-content">
        
        {/* TAB 1: DASHBOARD VIEW (Switches based on roles) */}
        <div style={{ display: activeTab === 'dashboard' ? 'block' : 'none' }}>
          {user.role === 'admin' && <DashboardAdmin />}
          {user.role === 'librarian' && <DashboardLibrarian />}
          {user.role === 'member' && <DashboardMember />}
        </div>

        {/* TAB 2: BOOK CATALOG */}
        <div style={{ display: activeTab === 'catalog' ? 'block' : 'none' }}>
          {user.role === 'member' ? (
            // Reuses the Member search grid
            <DashboardMember />
          ) : (
            // Reuses the Librarian inventory editor
            <DashboardLibrarian />
          )}
        </div>

        {/* TAB 3: ACTIVE LOANS LEDGER */}
        <div style={{ display: activeTab === 'loans' ? 'block' : 'none' }}>
          {user.role === 'member' ? (
            <DashboardMember />
          ) : (
            <DashboardLibrarian />
          )}
        </div>

        {/* TAB 4: RESERVATION HOLDS */}
        <div style={{ display: activeTab === 'reservations' ? 'block' : 'none' }}>
          {user.role === 'member' ? (
            <DashboardMember />
          ) : (
            <DashboardLibrarian />
          )}
        </div>

        {/* TAB 5: PROFILE PAGE */}
        <div style={{ display: activeTab === 'profile' ? 'block' : 'none' }}>
          <ProfileView />
        </div>

        {/* TAB 6: MEMBER DIRECTORY (Admin/Librarian only) */}
        <div style={{ display: activeTab === 'members' ? 'block' : 'none' }}>
          {user.role === 'admin' ? (
            <DashboardAdmin />
          ) : (
            <DashboardLibrarian />
          )}
        </div>

        {/* TAB 7: GLOBAL SETTINGS (Admin only) */}
        {user.role === 'admin' && (
          <div className="tab-panel" style={{ display: activeTab === 'settings' ? 'block' : 'none' }}>
            <div className="settings-container">
              
              {/* Left Sidebar Sub-navigation */}
              <aside className="settings-sidebar">
                <div className="settings-sidebar-header">
                  <h3 className="settings-sidebar-title">
                    <span style={{ fontSize: '14px' }}>⚙️</span> SYSTEM SETTINGS
                  </h3>
                </div>
                <nav className="settings-nav">
                  {[
                    { id: 'profile', label: 'General Profile', icon: '🏢' },
                    { id: 'policies', label: 'Rules & Policies', icon: '⚖️' },
                    { id: 'contact', label: 'Contact Details', icon: '📞' },
                    { id: 'map', label: 'Map Embed', icon: '🗺️' },
                    { id: 'socials', label: 'Social Accounts', icon: '🌐' },
                    { id: 'branches', label: 'Branches & Hours', icon: '📍' },
                    { id: 'features', label: 'System Features', icon: '🛡️' }
                  ].map((subTab) => {
                    const isActive = activeSubTab === subTab.id;
                    return (
                      <button
                        key={subTab.id}
                        type="button"
                        className={`settings-nav-item ${isActive ? 'active' : ''}`}
                        onClick={() => setActiveSubTab(subTab.id)}
                      >
                        <span style={{ fontSize: '15px' }}>{subTab.icon}</span>
                        <span>{subTab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </aside>

              {/* Right Settings Form Area */}
              <div className="settings-content">
                <form onSubmit={handleSettingsSubmit} style={{ display: 'flex', flexDirection: 'column', height: '100%', flexGrow: 1 }}>
                  
                  <div className="settings-form-body">
                    {activeSubTab === 'profile' && (
                      <div>
                        <header className="settings-pane-header">
                          <h4 className="settings-pane-title">
                            <span>🏢</span> General Library Profile
                          </h4>
                          <p className="settings-pane-desc">
                            Update the library's name and bio summary displayed on public views.
                          </p>
                        </header>
                        <div className="form-group" style={{ marginBottom: 20 }}>
                          <label className="form-label" htmlFor="settings-lib-name">Library Name</label>
                          <input 
                            type="text" 
                            id="settings-lib-name" 
                            className="form-control"
                            value={settings.libraryName}
                            onChange={(e) => setSettings({ ...settings, libraryName: e.target.value })}
                            required
                          />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label" htmlFor="settings-desc">Footer Bio / Description</label>
                          <textarea 
                            id="settings-desc" 
                            className="form-control"
                            rows="5"
                            style={{ resize: 'none' }}
                            placeholder="Brief details about library center displayed on website footers..."
                            value={settings.description || ''}
                            onChange={(e) => setSettings({ ...settings, description: e.target.value })}
                          ></textarea>
                        </div>
                      </div>
                    )}

                    {activeSubTab === 'policies' && (
                      <div>
                        <header className="settings-pane-header">
                          <h4 className="settings-pane-title">
                            <span>⚖️</span> Rules & Policies
                          </h4>
                          <p className="settings-pane-desc">
                            Configure standard checkout intervals, fines, and maximum loan capacity values.
                          </p>
                        </header>
                        <div className="form-group" style={{ marginBottom: 20 }}>
                          <label className="form-label" htmlFor="settings-duration">Standard Borrow Duration (Days)</label>
                          <input 
                            type="number" 
                            id="settings-duration" 
                            className="form-control"
                            value={settings.loanDurationDays}
                            onChange={(e) => setSettings({ ...settings, loanDurationDays: parseInt(e.target.value, 10) })}
                            required
                          />
                        </div>
                        <div className="form-row-2col" style={{ marginBottom: 0 }}>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" htmlFor="settings-rate">Daily Late Fine Rate ($)</label>
                            <input 
                              type="number" 
                              step="0.1" 
                              id="settings-rate" 
                              className="form-control"
                              value={settings.fineRatePerDay}
                              onChange={(e) => setSettings({ ...settings, fineRatePerDay: parseFloat(e.target.value) })}
                              required
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" htmlFor="settings-max">Max Active Loans per Member</label>
                            <input 
                              type="number" 
                              id="settings-max" 
                              className="form-control"
                              value={settings.maxActiveLoans}
                              onChange={(e) => setSettings({ ...settings, maxActiveLoans: parseInt(e.target.value, 10) })}
                              required
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {activeSubTab === 'contact' && (
                      <div>
                        <header className="settings-pane-header">
                          <h4 className="settings-pane-title">
                            <span>📞</span> Core Contact Details
                          </h4>
                          <p className="settings-pane-desc">
                            Provide phone numbers, support emails, and main branch address information.
                          </p>
                        </header>
                        <div className="form-row-2col" style={{ marginBottom: 20 }}>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" htmlFor="settings-phone">Contact Phone</label>
                            <input 
                              type="text" 
                              id="settings-phone" 
                              className="form-control"
                              value={settings.phone}
                              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                              required
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" htmlFor="settings-email">Support Email</label>
                            <input 
                              type="email" 
                              id="settings-email" 
                              className="form-control"
                              value={settings.email}
                              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                              required
                            />
                          </div>
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label" htmlFor="settings-address">Main Branch Address</label>
                          <textarea 
                            id="settings-address" 
                            className="form-control"
                            rows="4"
                            style={{ resize: 'none' }}
                            value={settings.address}
                            onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                            required
                          ></textarea>
                        </div>
                      </div>
                    )}

                    {activeSubTab === 'map' && (
                      <div>
                        <header className="settings-pane-header">
                          <h4 className="settings-pane-title">
                            <span>🗺️</span> Geolocation Map Embed
                          </h4>
                          <p className="settings-pane-desc">
                            Input your physical address Google Map link to render an interactive map in the footer.
                          </p>
                        </header>
                        <div className="form-group" style={{ marginBottom: 15 }}>
                          <label className="form-label" htmlFor="settings-map">Google Map Search Link or Embed URL</label>
                          <input 
                            type="text" 
                            id="settings-map" 
                            className="form-control"
                            placeholder="https://www.google.com/maps/search/address..."
                            value={settings.mapEmbedUrl || ''}
                            onChange={(e) => setSettings({ ...settings, mapEmbedUrl: e.target.value })}
                          />
                        </div>
                        <div className="settings-info-card">
                          <span style={{ fontSize: '18px' }}>💡</span>
                          <span className="settings-info-card-text">
                            <strong>Protip:</strong> You can paste a standard Google Maps URL from your browser address bar (search queries or specific pins) or a raw iframe source link. The portal automatically resolves it to a safe, responsive interactive map.
                          </span>
                        </div>
                      </div>
                    )}

                    {activeSubTab === 'socials' && (
                      <div>
                        <header className="settings-pane-header">
                          <h4 className="settings-pane-title">
                            <span>🌐</span> Social Media Accounts
                          </h4>
                          <p className="settings-pane-desc">
                            Manage links for social channels. Empty fields are dynamically hidden from the footer.
                          </p>
                        </header>
                        
                        <div className="form-row-2col" style={{ marginBottom: 20 }}>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" htmlFor="settings-whatsapp">WhatsApp Link</label>
                            <div className="social-input-wrapper">
                              <span className="social-input-icon">💬</span>
                              <input 
                                type="text" 
                                id="settings-whatsapp" 
                                className="form-control social-input-field"
                                placeholder={settings.whatsappUrl === '' ? "Disabled (Will not show in footer)" : "https://www.whatsapp.com"}
                                value={settings.whatsappUrl || ''}
                                onChange={(e) => setSettings({ ...settings, whatsappUrl: e.target.value })}
                              />
                              {settings.whatsappUrl !== '' && (
                                <button
                                  type="button"
                                  className="social-delete-btn"
                                  title="Disable / Remove Social Icon"
                                  onClick={() => setSettings({ ...settings, whatsappUrl: '' })}
                                >
                                  🗑
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" htmlFor="settings-instagram">Instagram Link</label>
                            <div className="social-input-wrapper">
                              <span className="social-input-icon">📸</span>
                              <input 
                                type="text" 
                                id="settings-instagram" 
                                className="form-control social-input-field"
                                placeholder={settings.instagramUrl === '' ? "Disabled (Will not show in footer)" : "https://www.instagram.com"}
                                value={settings.instagramUrl || ''}
                                onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })}
                              />
                              {settings.instagramUrl !== '' && (
                                <button
                                  type="button"
                                  className="social-delete-btn"
                                  title="Disable / Remove Social Icon"
                                  onClick={() => setSettings({ ...settings, instagramUrl: '' })}
                                >
                                  🗑
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="form-row-2col" style={{ marginBottom: 24 }}>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" htmlFor="settings-twitter">Twitter / X Link</label>
                            <div className="social-input-wrapper">
                              <span className="social-input-icon">🐦</span>
                              <input 
                                type="text" 
                                id="settings-twitter" 
                                className="form-control social-input-field"
                                placeholder={settings.twitterUrl === '' ? "Disabled (Will not show in footer)" : "https://x.com"}
                                value={settings.twitterUrl || ''}
                                onChange={(e) => setSettings({ ...settings, twitterUrl: e.target.value })}
                              />
                              {settings.twitterUrl !== '' && (
                                <button
                                  type="button"
                                  className="social-delete-btn"
                                  title="Disable / Remove Social Icon"
                                  onClick={() => setSettings({ ...settings, twitterUrl: '' })}
                                >
                                  🗑
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" htmlFor="settings-facebook">Facebook Link</label>
                            <div className="social-input-wrapper">
                              <span className="social-input-icon">👥</span>
                              <input 
                                type="text" 
                                id="settings-facebook" 
                                className="form-control social-input-field"
                                placeholder={settings.facebookUrl === '' ? "Disabled (Will not show in footer)" : "https://www.facebook.com"}
                                value={settings.facebookUrl || ''}
                                onChange={(e) => setSettings({ ...settings, facebookUrl: e.target.value })}
                              />
                              {settings.facebookUrl !== '' && (
                                <button
                                  type="button"
                                  className="social-delete-btn"
                                  title="Disable / Remove Social Icon"
                                  onClick={() => setSettings({ ...settings, facebookUrl: '' })}
                                >
                                  🗑
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* ADDITIONAL DYNAMIC SOCIAL LINKS */}
                        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 20 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                            <span className="form-label" style={{ fontWeight: 700, fontSize: '13px' }}>🌐 Additional Custom Social Links</span>
                            <button 
                              type="button" 
                              className="btn btn-secondary btn-sm"
                              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px' }}
                              onClick={() => {
                                const current = settings.customSocialLinks || [];
                                setSettings({
                                  ...settings,
                                  customSocialLinks: [...current, { platform: 'LinkedIn', url: '' }]
                                });
                              }}
                            >
                              ➕ Add Link
                            </button>
                          </div>

                          {(!settings.customSocialLinks || settings.customSocialLinks.length === 0) ? (
                            <div style={{ padding: '20px', background: 'var(--bg-main)', border: '1px dashed var(--border-color)', borderRadius: 12, fontSize: 13, color: 'var(--text-muted)', textAlign: 'center' }}>
                              No additional custom social links configured. Click "Add Link" to add more.
                            </div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                              {settings.customSocialLinks.map((link, idx) => (
                                <div key={idx} className="custom-social-row">
                                  <select
                                    className="form-control custom-social-select"
                                    value={link.platform}
                                    onChange={(e) => {
                                      const updated = [...settings.customSocialLinks];
                                      updated[idx].platform = e.target.value;
                                      setSettings({ ...settings, customSocialLinks: updated });
                                    }}
                                  >
                                    <option value="LinkedIn">LinkedIn</option>
                                    <option value="YouTube">YouTube</option>
                                    <option value="GitHub">GitHub</option>
                                    <option value="TikTok">TikTok</option>
                                    <option value="Pinterest">Pinterest</option>
                                    <option value="Reddit">Reddit</option>
                                    <option value="Website">Website</option>
                                  </select>
                                  
                                  <input 
                                    type="url" 
                                    className="form-control custom-social-input"
                                    placeholder="Profile / Link URL (https://...)"
                                    value={link.url}
                                    onChange={(e) => {
                                      const updated = [...settings.customSocialLinks];
                                      updated[idx].url = e.target.value;
                                      setSettings({ ...settings, customSocialLinks: updated });
                                    }}
                                    required
                                  />
                                  
                                  <button
                                    type="button"
                                    className="custom-social-delete"
                                    title="Remove custom link"
                                    onClick={() => {
                                      const updated = settings.customSocialLinks.filter((_, i) => i !== idx);
                                      setSettings({ ...settings, customSocialLinks: updated });
                                    }}
                                  >
                                    🗑
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {activeSubTab === 'branches' && (
                      <div>
                        <header className="settings-pane-header">
                          <h4 className="settings-pane-title">
                            <span>📍</span> Branches & Hours
                          </h4>
                          <p className="settings-pane-desc">
                            Update individual physical branches and their specific operating hours.
                          </p>
                        </header>
                        <div className="form-row-2col" style={{ marginBottom: 0 }}>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" htmlFor="settings-branches">Our Branches (One per line)</label>
                            <textarea 
                              id="settings-branches" 
                              className="form-control"
                              rows="6"
                              style={{ resize: 'none' }}
                              value={settings.branches || ''}
                              onChange={(e) => setSettings({ ...settings, branches: e.target.value })}
                            ></textarea>
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" htmlFor="settings-hours">Working Hours (One per line)</label>
                            <textarea 
                              id="settings-hours" 
                              className="form-control"
                              rows="6"
                              style={{ resize: 'none' }}
                              value={settings.workingHours || ''}
                              onChange={(e) => setSettings({ ...settings, workingHours: e.target.value })}
                            ></textarea>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeSubTab === 'features' && (
                      <div>
                        <header className="settings-pane-header">
                          <h4 className="settings-pane-title">
                            <span>🛡️</span> System Features & Safety
                          </h4>
                          <p className="settings-pane-desc">
                            Enable or disable system-wide features and security constraints in real-time.
                          </p>
                        </header>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                          {(settings.features || []).map((feature) => (
                            <div key={feature.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', background: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: '12px' }}>
                              <div style={{ marginRight: 16 }}>
                                <span style={{ fontWeight: 700, display: 'block', fontSize: '14px', color: 'var(--text-main)' }}>
                                  {feature.name}
                                </span>
                                <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginTop: 2 }}>
                                  {feature.description}
                                </span>
                                {!feature.isSystem && (
                                  <button
                                    type="button"
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      color: 'var(--danger)',
                                      padding: 0,
                                      marginTop: 8,
                                      fontSize: '11px',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 4
                                    }}
                                    onClick={() => {
                                      const updated = settings.features.filter(f => f.id !== feature.id);
                                      const nextSettings = { ...settings, features: updated };
                                      if (feature.key) {
                                        nextSettings[feature.key] = false;
                                      }
                                      setSettings(nextSettings);
                                      showToast(`Feature "${feature.name}" removed! Remember to save configurations.`, 'info');
                                    }}
                                  >
                                    🗑️ Remove Feature
                                  </button>
                                )}
                              </div>
                              <label className="switch-container" style={{ position: 'relative', display: 'inline-block', width: 48, height: 26, flexShrink: 0 }}>
                                <input 
                                  type="checkbox"
                                  checked={feature.enabled !== false}
                                  onChange={(e) => {
                                    const checked = e.target.checked;
                                    const updated = (settings.features || []).map(f => {
                                      if (f.id === feature.id) return { ...f, enabled: checked };
                                      return f;
                                    });
                                    const nextSettings = { ...settings, features: updated };
                                    if (feature.key) {
                                      nextSettings[feature.key] = checked;
                                    }
                                    setSettings(nextSettings);
                                  }}
                                  style={{ opacity: 0, width: 0, height: 0 }}
                                />
                                <span className="slider-round" style={{
                                  position: 'absolute',
                                  cursor: 'pointer',
                                  top: 0, left: 0, right: 0, bottom: 0,
                                  backgroundColor: feature.enabled !== false ? 'var(--primary)' : '#ccc',
                                  transition: '0.4s',
                                  borderRadius: 34
                                }}>
                                  <span style={{
                                    position: 'absolute',
                                    content: '',
                                    height: 18, width: 18,
                                    left: feature.enabled !== false ? 26 : 4,
                                    bottom: 4,
                                    backgroundColor: 'white',
                                    transition: '0.4s',
                                    borderRadius: '50%'
                                  }}></span>
                                </span>
                              </label>
                            </div>
                          ))}
                        </div>

                        {/* Add Custom Feature Form */}
                        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 20, marginTop: 24 }}>
                          <h5 style={{ fontWeight: 700, marginBottom: 12, fontSize: '14px', color: 'var(--text-main)' }}>➕ Add New Feature Add-on</h5>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16, background: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: '12px' }}>
                            <div className="form-row-2col" style={{ marginBottom: 0 }}>
                              <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label" style={{ fontSize: 11 }}>Feature Name</label>
                                <input
                                  type="text"
                                  className="form-control"
                                  placeholder="e.g. Community Chat Room"
                                  value={newFeatureName}
                                  onChange={(e) => setNewFeatureName(e.target.value)}
                                />
                              </div>
                              <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label" style={{ fontSize: 11 }}>Predefined Action Type</label>
                                <select
                                  className="form-control"
                                  value={newFeatureType}
                                  onChange={(e) => {
                                    const typeVal = e.target.value;
                                    setNewFeatureType(typeVal);
                                    if (typeVal === 'reviews') {
                                      setNewFeatureName('Book Ratings & Reviews');
                                      setNewFeatureDesc('Allow library members to rate and review books from the catalog.');
                                    } else if (typeVal === 'ebooks') {
                                      setNewFeatureName('Digital eBook Previews');
                                      setNewFeatureDesc('Allow library members to view digital previews of book chapters.');
                                    } else if (typeVal === 'rooms') {
                                      setNewFeatureName('Study Room booking');
                                      setNewFeatureDesc('Allow library members to book study spaces and computer desks online.');
                                    } else if (typeVal === 'fines') {
                                      setNewFeatureName('Online Late Fee Payment');
                                      setNewFeatureDesc('Allow members to pay off accumulated fines using simulated payment cards.');
                                    } else {
                                      setNewFeatureName('');
                                      setNewFeatureDesc('');
                                    }
                                  }}
                                >
                                  <option value="custom">Custom Feature (Display Only)</option>
                                  <option value="reviews">Book Ratings & Reviews</option>
                                  <option value="ebooks">Digital eBook Previews</option>
                                  <option value="rooms">Study Room booking</option>
                                  <option value="fines">Online Late Fee Payment</option>
                                </select>
                              </div>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label" style={{ fontSize: 11 }}>Feature Description</label>
                              <input
                                type="text"
                                className="form-control"
                                placeholder="Describe what this feature enables for library patrons..."
                                value={newFeatureDesc}
                                onChange={(e) => setNewFeatureDesc(e.target.value)}
                              />
                            </div>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ alignSelf: 'flex-start', marginTop: 4, fontWeight: 600 }}
                              onClick={() => {
                                if (!newFeatureName.trim()) {
                                  showToast('Please provide a feature name', 'error');
                                  return;
                                }
                                const id = newFeatureType === 'custom' ? `custom-${Date.now()}` : newFeatureType;
                                const key = newFeatureType === 'custom' ? `isCustom_${Date.now()}` : `is${newFeatureType.charAt(0).toUpperCase() + newFeatureType.slice(1)}Enabled`;
                                const newFeatureObj = {
                                  id,
                                  key,
                                  name: newFeatureName,
                                  description: newFeatureDesc,
                                  enabled: true,
                                  isSystem: false
                                };
                                const updatedFeatures = [...(settings.features || []), newFeatureObj];
                                setSettings({
                                  ...settings,
                                  features: updatedFeatures,
                                  [key]: true
                                });
                                setNewFeatureName('');
                                setNewFeatureDesc('');
                                setNewFeatureType('custom');
                                showToast('Feature added successfully! Remember to save configurations.', 'success');
                              }}
                            >
                              Add Feature Add-on
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* SUBMIT BUTTON FOOTER */}
                  <footer className="settings-form-footer">
                    <button type="submit" className="btn btn-primary" disabled={settingsLoading} style={{ padding: '12px 28px', display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 4px 12px var(--primary-glow)' }}>
                      <span>{settingsLoading ? 'Saving...' : '💾'}</span>
                      <span>{settingsLoading ? 'Saving Configurations...' : 'Save Configurations'}</span>
                    </button>
                  </footer>
                </form>
              </div>

            </div>
          </div>
        )}

        {/* GLOBAL FOOTER INSIDE MAIN CONTAINER */}
        <Footer />
      </main>

      {/* RENDER TOAST ALERTS */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            <span>{toast.type === 'success' ? '✓' : toast.type === 'error' ? '❌' : 'ℹ️'}</span>
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
