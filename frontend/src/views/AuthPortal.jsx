import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export const AuthPortal = () => {
  const { login, verify2FA, register, forgotPassword, resetPassword, showToast, settings } = useAuth();
  
  const isSelfRegEnabled = settings ? settings.isSelfRegistrationEnabled !== false : true;
  
  const [authTab, setAuthTab] = useState('login'); // 'login', 'register', 'forgot-password', 'reset-password'
  const [selectedRole, setSelectedRole] = useState('member'); // 'admin', 'librarian', 'member'
  
  // Login Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);

  // Registration Form States
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPass, setRegConfirmPass] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regShowPass, setRegShowPass] = useState(false);
  const [regLoading, setRegLoading] = useState(false);
  const [regRole, setRegRole] = useState('member'); // 'member', 'librarian'
  const [showPendingSuccess, setShowPendingSuccess] = useState(false);

  // 2FA Dialog States
  const [require2FA, setRequire2FA] = useState(false);
  const [tempToken, setTempToken] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [otpLoading, setOtpLoading] = useState(false);

  // Forgot Password / Password Reset States
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [resetUserId, setResetUserId] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetConfirmPass, setResetConfirmPass] = useState('');
  const [resetShowPass, setResetShowPass] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [simulatedCode, setSimulatedCode] = useState('');

  // Pre-fill fields on remember me check
  useEffect(() => {
    const savedEmail = localStorage.getItem('rememberedEmail');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  const handleRoleChange = (role) => {
    setSelectedRole(role);
    setEmail('');
    setPassword('');
    setShowPass(false);
    setSimulatedCode('');
    if (role === 'member') {
      const savedEmail = localStorage.getItem('rememberedEmail');
      if (savedEmail) {
        setEmail(savedEmail);
        setRememberMe(true);
      }
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      return showToast('Please enter both email and password', 'error');
    }
    
    setLoginLoading(true);
    try {
      // expectedRole: member, admin, or librarian
      const result = await login(email, password, selectedRole);
      
      if (rememberMe && selectedRole === 'member') {
        localStorage.setItem('rememberedEmail', email);
      } else {
        localStorage.removeItem('rememberedEmail');
      }

      if (result && result.require2FA) {
        setTempToken(result.tempToken);
        setResetUserId(result.userId);
        setRequire2FA(true);
        if (result.code) {
          setSimulatedCode(result.code);
          showToast(`[SIMULATOR] Two-Factor Verification Code: ${result.code}`, 'info');
        } else {
          showToast('Two-Factor Authentication OTP code sent to Simulated Alerts Drawer!', 'info');
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!regName || !regEmail || !regPassword || !regPhone || !regAddress) {
      return showToast('All fields are required', 'error');
    }
    if (regPassword !== regConfirmPass) {
      return showToast('Passwords do not match', 'error');
    }
    if (regPassword.length !== 5) {
      return showToast('Password must be exactly 5 characters long', 'error');
    }
    if (regPhone.length !== 10 || !/^\d+$/.test(regPhone)) {
      return showToast('Phone number must be exactly 10 digits', 'error');
    }

    setRegLoading(true);
    try {
      const result = await register(regName, regEmail, regPassword, regPhone, regAddress, regRole);
      if (result && result.pendingApproval) {
        setShowPendingSuccess(true);
      } else {
        setAuthTab('login');
        setSelectedRole('member');
        setEmail(regEmail);
        setPassword('');
        // Clean registration fields
        setRegName('');
        setRegEmail('');
        setRegPassword('');
        setRegConfirmPass('');
        setRegPhone('');
        setRegAddress('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRegLoading(false);
    }
  };

  const handleOtpChange = (index, val) => {
    if (!/^\d*$/.test(val)) return; // Allow numbers only
    
    const newDigits = [...otpDigits];
    newDigits[index] = val.substring(val.length - 1);
    setOtpDigits(newDigits);

    // Auto-focus next input box
    if (val && index < 5) {
      const nextInput = document.getElementById(`otp-digit-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    // Backspace: focus previous input box
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      const prevInput = document.getElementById(`otp-digit-${index - 1}`);
      if (prevInput) {
        prevInput.focus();
        const newDigits = [...otpDigits];
        newDigits[index - 1] = '';
        setOtpDigits(newDigits);
      }
    }
  };

  const handle2FAVerifySubmit = async (e) => {
    e.preventDefault();
    const code = otpDigits.join('');
    if (code.length < 6) {
      return showToast('Please enter all 6 digits of the OTP code', 'error');
    }

    setOtpLoading(true);
    try {
      await verify2FA(code, tempToken);
      setRequire2FA(false);
      setOtpDigits(['', '', '', '', '', '']);
    } catch (err) {
      console.error(err);
    } finally {
      setOtpLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!forgotEmail) {
      return showToast('Please enter your email address', 'error');
    }
    
    setForgotLoading(true);
    try {
      const result = await forgotPassword(forgotEmail);
      if (result && result.success) {
        setResetUserId(result.userId);
        setAuthTab('reset-password');
        if (result.code) {
          setSimulatedCode(result.code);
          showToast(`[SIMULATOR] Password Reset Code: ${result.code}`, 'info');
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (!resetCode || !resetNewPass || !resetConfirmPass) {
      return showToast('Please fill all fields', 'error');
    }
    if (resetNewPass !== resetConfirmPass) {
      return showToast('New passwords do not match', 'error');
    }
    if (resetNewPass.length !== 5) {
      return showToast('Password must be exactly 5 characters long', 'error');
    }

    setResetLoading(true);
    try {
      const result = await resetPassword(resetUserId, resetCode, resetNewPass);
      if (result && result.success) {
        setAuthTab('login');
        setSelectedRole('member');
        setSimulatedCode('');
        // Clean fields
        setForgotEmail('');
        setResetCode('');
        setResetNewPass('');
        setResetConfirmPass('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setResetLoading(false);
    }
  };

  // Demo Login Quick-Fill handler
  const fillDemoLogin = (role) => {
    setSimulatedCode('');
    if (role === 'admin') {
      setSelectedRole('admin');
      setEmail('admin@library.com');
      setPassword('admin123');
    } else if (role === 'librarian') {
      setSelectedRole('librarian');
      setEmail('librarian@library.com');
      setPassword('librarian123');
    } else if (role === 'member') {
      setSelectedRole('member');
      setEmail('john.doe@email.com');
      setPassword('member123');
    }
    setShowPass(false);
    setAuthTab('login');
  };

  return (
    <>
      {/* Centered Top Header */}
      <div className="auth-header-top-centered">
        <div className="premium-logo-centered-wrapper" style={{ marginBottom: 16, display: 'flex', justifyContent: 'center' }}>
          <svg 
            className="premium-logo-svg" 
            width="56" 
            height="56" 
            viewBox="0 0 24 24" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
            style={{ filter: 'drop-shadow(0 0 12px rgba(255, 215, 0, 0.55))' }}
          >
            <defs>
              <linearGradient id="gold-grad-auth" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff9d6" />
                <stop offset="50%" stopColor="#ffd700" />
                <stop offset="100%" stopColor="#c79c1e" />
              </linearGradient>
            </defs>
            <path 
              d="M4 9L7.5 12.5L12 7L16.5 12.5L20 9L18.5 16.5L5.5 16.5L4 9Z" 
              fill="url(#gold-grad-auth)" 
            />
            <path 
              d="M3 20.5C7.5 19 12 19 12 19C12 19 16.5 19 21 20.5V17C16.5 15.5 12 15.5 12 15.5C12 15.5 7.5 15.5 3 17V20.5Z" 
              fill="url(#gold-grad-auth)" 
            />
            <path 
              d="M12 15.5V19" 
              stroke="#0f172a" 
              strokeWidth="1.5" 
              strokeLinecap="round"
            />
          </svg>
        </div>
        <h1 className="brand-title-centered">APEX LIBRARY SYSTEM</h1>
        <p className="brand-tagline-centered">Where knowledge meets innovation</p>
      </div>

      {/* Main Container Card */}
      {showPendingSuccess ? (
        /* PENDING APPROVAL SUCCESS VIEW */
        <div className="auth-card">
          <div className="auth-header-gradient-indigo" style={{ padding: '24px 24px' }}>
            <div className="auth-header-icon" style={{ fontSize: 32 }}>⏳</div>
            <h3 className="auth-header-title" style={{ fontSize: 20 }}>Application Submitted</h3>
            <p className="auth-header-subtitle" style={{ fontSize: 10 }}>Staff Account Pending Approval</p>
          </div>
          <div className="auth-body-content" style={{ padding: '24px 24px', textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📝</div>
            <p style={{ color: 'var(--text-main)', fontSize: '15px', fontWeight: 'bold', marginBottom: '8px' }}>
              Thank you, {regName || 'Applicant'}!
            </p>
            <p className="text-muted" style={{ fontSize: 13, marginBottom: 24, lineHeight: 1.6 }}>
              Your application for a Staff (Librarian) account using email <strong>{regEmail}</strong> has been received. It has been forwarded to the administration.
            </p>
            <div style={{ background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.2)', borderRadius: '12px', padding: '16px', marginBottom: '24px', textAlign: 'left' }}>
              <h5 style={{ color: 'var(--primary-light)', fontSize: '12px', fontWeight: 'bold', marginBottom: '6px', textTransform: 'uppercase' }}>Next Steps:</h5>
              <ul style={{ paddingLeft: '20px', margin: 0, fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                <li>Admin will review registration details.</li>
                <li>Upon approval, a notification will be sent to your account.</li>
                <li>You will then be allowed to log into the Staff Portal.</li>
              </ul>
            </div>
            <button 
              type="button" 
              className="btn-purple-gradient" 
              onClick={() => {
                setShowPendingSuccess(false);
                setAuthTab('login');
                setSelectedRole('librarian');
                // clear form
                setRegName('');
                setRegEmail('');
                setRegPassword('');
                setRegConfirmPass('');
                setRegPhone('');
                setRegAddress('');
              }}
            >
              ➜ Go to Login
            </button>
          </div>
        </div>
      ) : require2FA ? (
        /* TWO-FACTOR AUTHENTICATION OTP DIALOG */
        <div className="auth-card">
          <div className="auth-header-gradient-indigo" style={{ padding: '24px 24px' }}>
            <div className="auth-header-icon" style={{ fontSize: 32 }}>🔑</div>
            <h3 className="auth-header-title" style={{ fontSize: 20 }}>Two-Factor Security</h3>
            <p className="auth-header-subtitle" style={{ fontSize: 10 }}>Session Verification Required</p>
          </div>
          <div className="auth-body-content" style={{ padding: '24px 24px' }}>
            <p className="text-muted" style={{ fontSize: 13, marginBottom: 20, textAlign: 'center', lineHeight: 1.5 }}>
              A simulated 6-digit OTP code has been sent to your inbox alerts drawer. Please enter the digits below to authenticate this session.
            </p>
            {simulatedCode && (
              <div className="simulator-code-display" style={{ background: 'rgba(255, 215, 0, 0.1)', border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px', padding: '12px', marginBottom: '20px', textAlign: 'center' }}>
                <span style={{ color: '#ffd700', fontSize: '14px', fontWeight: 'bold', letterSpacing: '0.5px' }}>🔑 SIMULATOR SECURITY CODE: {simulatedCode}</span>
              </div>
            )}
            
            <form onSubmit={handle2FAVerifySubmit}>
              <div className="otp-inputs-wrapper">
                {otpDigits.map((digit, index) => (
                  <input 
                    key={index}
                    type="text" 
                    id={`otp-digit-${index}`}
                    className="otp-digit-input"
                    maxLength="1"
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    autoFocus={index === 0}
                    required
                  />
                ))}
              </div>
              
              <button type="submit" className="btn-purple-gradient" disabled={otpLoading}>
                {otpLoading ? 'Verifying Session...' : '✓ Verify & Authenticate'}
              </button>
              <button 
                type="button" 
                className="btn-outline-purple" 
                style={{ marginTop: 12 }} 
                onClick={() => setRequire2FA(false)}
              >
                Cancel & Back
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* STANDARD FORM CARDS */
        <div className="auth-card">
          {/* LOGIN CARD */}
          {authTab === 'login' && (
            <>
              {/* Role Selection Tabs */}
              <div className="role-selection-tabs">
                <button 
                  type="button" 
                  className={`role-tab-btn ${selectedRole === 'admin' ? 'active' : ''}`}
                  onClick={() => handleRoleChange('admin')}
                >
                  <span>👨‍💼</span> Admin
                </button>
                <button 
                  type="button" 
                  className={`role-tab-btn ${selectedRole === 'librarian' ? 'active' : ''}`}
                  onClick={() => handleRoleChange('librarian')}
                >
                  <span>📚</span> Staff
                </button>
                <button 
                  type="button" 
                  className={`role-tab-btn ${selectedRole === 'member' ? 'active' : ''}`}
                  onClick={() => handleRoleChange('member')}
                >
                  <span>👤</span> Member
                </button>
              </div>

              <div className="auth-body-content" style={{ padding: '0 4px' }}>
                <form onSubmit={handleLoginSubmit}>
                  <div className="form-group">
                    <label className={selectedRole === 'member' ? 'form-label-pink' : 'form-label-indigo'} htmlFor="login-email">✉ Email Address</label>
                    <input 
                      type="email" 
                      id="login-email" 
                      className="auth-input" 
                      placeholder={selectedRole === 'admin' ? 'admin@library.com' : selectedRole === 'librarian' ? 'librarian@library.com' : 'john.doe@email.com'}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className={selectedRole === 'member' ? 'form-label-pink' : 'form-label-indigo'} htmlFor="login-password">🔑 Password</label>
                    <div className="auth-input-wrapper">
                      <input 
                        type={showPass ? "text" : "password"} 
                        id="login-password" 
                        className="auth-input" 
                        placeholder="••••••••" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required 
                      />
                      <button 
                        type="button" 
                        className="password-toggle-eye" 
                        onClick={() => setShowPass(!showPass)}
                      >
                        {showPass ? '🙈' : '👁'}
                      </button>
                    </div>
                  </div>
                  <div className="remember-me-group">
                    <label className="remember-checkbox-label">
                      <input 
                        type="checkbox" 
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                      />
                      <span>Remember me</span>
                    </label>
                  </div>
                  <button type="submit" className="btn-purple-gradient" disabled={loginLoading}>
                    {loginLoading ? 'Signing In...' : `➜ Sign In as ${selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)}`}
                  </button>
                </form>
                
                <div style={{ textAlign: 'center', marginTop: 20 }}>
                  <a href="#" className="forgot-password-link-purple" onClick={() => setAuthTab('forgot-password')}>❓ Forgot Password?</a>
                </div>
                
                {selectedRole === 'member' && isSelfRegEnabled && (
                  <>
                    <div className="auth-divider">New member?</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <button 
                        type="button" 
                        className="btn-outline-purple" 
                        onClick={() => {
                          setAuthTab('register');
                          setRegRole('member');
                        }}
                      >
                        👤 Create Member Account
                      </button>
                    </div>
                  </>
                )}
                
                {selectedRole === 'member' && !isSelfRegEnabled && (
                  <div style={{ textAlign: 'center', marginTop: 24, padding: 12, borderRadius: 8, background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.15)', color: '#ef4444', fontSize: '12px', fontWeight: 600 }}>
                    🔒 Member registration is currently disabled by the administrator.
                  </div>
                )}
                
                {selectedRole === 'librarian' && isSelfRegEnabled && (
                  <>
                    <div className="auth-divider">New staff?</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <button 
                        type="button" 
                        className="btn-outline-purple" 
                        onClick={() => {
                          setAuthTab('register');
                          setRegRole('librarian');
                        }}
                      >
                        📚 Apply as Staff
                      </button>
                    </div>
                  </>
                )}
                
                {selectedRole === 'librarian' && !isSelfRegEnabled && (
                  <div style={{ textAlign: 'center', marginTop: 24, padding: 12, borderRadius: 8, background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.15)', color: '#ef4444', fontSize: '12px', fontWeight: 600 }}>
                    🔒 Staff applications are currently disabled by the administrator.
                  </div>
                )}
                
                <div className="auth-card-footer" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: 16 }}>
                  <span>🔒 Secure SSL Encrypted Gateway</span>
                </div>
              </div>
            </>
          )}

          {/* REGISTER MEMBER CARD */}
          {authTab === 'register' && (
            <>
              <div className={regRole === 'member' ? 'auth-header-gradient-pink' : 'auth-header-gradient-indigo'}>
                <div className="auth-header-icon">{regRole === 'member' ? '📖' : '📚'}</div>
                <h2 className="auth-header-title">{regRole === 'member' ? 'Register Member' : 'Apply as Staff'}</h2>
                <h3 className="auth-header-subtitle">{regRole === 'member' ? 'Join Apex Library Catalog' : 'Submit Librarian Application'}</h3>
              </div>
              <div className="auth-body-content">


                <form onSubmit={handleRegisterSubmit}>
                  <div className="form-row-2col">
                    <div className="form-group">
                      <label className={regRole === 'member' ? 'form-label-pink' : 'form-label-indigo'} htmlFor="register-name">👤 Full Name</label>
                      <input 
                        type="text" 
                        id="register-name" 
                        className="auth-input" 
                        placeholder="John Doe" 
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        required 
                      />
                    </div>
                    <div className="form-group">
                      <label className={regRole === 'member' ? 'form-label-pink' : 'form-label-indigo'} htmlFor="register-phone">📞 Contact Phone</label>
                      <input 
                        type="text" 
                        id="register-phone" 
                        className="auth-input" 
                        placeholder="10-digit number" 
                        value={regPhone}
                        maxLength="10"
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '');
                          setRegPhone(val);
                        }}
                        required 
                      />
                      <span className="form-subtitle-helper">Must be exactly 10 digits</span>
                    </div>
                  </div>
                  
                  <div className="form-group">
                    <label className={regRole === 'member' ? 'form-label-pink' : 'form-label-indigo'} htmlFor="register-email">✉ Email Address</label>
                    <input 
                      type="email" 
                      id="register-email" 
                      className="auth-input" 
                      placeholder="you@domain.com" 
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      required 
                    />
                  </div>
                  
                  <div className="form-row-2col">
                    <div className="form-group">
                      <label className={regRole === 'member' ? 'form-label-pink' : 'form-label-indigo'} htmlFor="register-password">🔑 Password</label>
                      <div className="auth-input-wrapper">
                        <input 
                          type={regShowPass ? "text" : "password"} 
                          id="register-password" 
                          className="auth-input" 
                          placeholder="Exactly 5 characters" 
                          value={regPassword}
                          maxLength="5"
                          onChange={(e) => setRegPassword(e.target.value)}
                          required 
                        />
                        <button 
                          type="button" 
                          className="password-toggle-eye" 
                          onClick={() => setRegShowPass(!regShowPass)}
                        >
                          {regShowPass ? '🙈' : '👁'}
                        </button>
                      </div>
                      <span className="form-subtitle-helper">Exactly 5 characters</span>
                    </div>
                    <div className="form-group">
                      <label className={regRole === 'member' ? 'form-label-pink' : 'form-label-indigo'} htmlFor="register-confirm-password">🔑 Confirm Password</label>
                      <input 
                        type="password" 
                        id="register-confirm-password" 
                        className="auth-input" 
                        placeholder="Re-enter password" 
                        value={regConfirmPass}
                        onChange={(e) => setRegConfirmPass(e.target.value)}
                        required 
                      />
                    </div>
                  </div>
                  
                  <div className="form-group">
                    <label className={regRole === 'member' ? 'form-label-pink' : 'form-label-indigo'} htmlFor="register-address">📍 Home Address</label>
                    <textarea 
                      id="register-address" 
                      className="auth-input" 
                      placeholder="Street, City, Zip" 
                      rows="2" 
                      style={{ resize: 'none' }}
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      required
                    ></textarea>
                  </div>
                  
                  <button type="submit" className="btn-purple-gradient" disabled={regLoading}>
                    {regRole === 'member' ? (
                      regLoading ? 'Registering User...' : '👤 Create Account'
                    ) : (
                      regLoading ? 'Submitting Application...' : '✉ Submit Application'
                    )}
                  </button>
                </form>
                
                <div className="auth-divider">Already Registered?</div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <button type="button" className="btn-outline-purple" onClick={() => setAuthTab('login')}>➜ Login Here</button>
                </div>
              </div>
            </>
          )}

          {/* FORGOT PASSWORD CARD (STEP 1) */}
          {authTab === 'forgot-password' && (
            <>
              <div className="auth-header-gradient-indigo">
                <div className="auth-header-icon">🔑</div>
                <h2 className="auth-header-title">Forgot Password</h2>
                <h3 className="auth-header-subtitle">Library Reset Service</h3>
              </div>
              <div className="auth-body-content">
                <div className="reset-steps-bar">
                  <div className="reset-step-badge active">1</div>
                  <div className="reset-step-badge">2</div>
                </div>
                
                <p className="text-muted" style={{ fontSize: 13, marginBottom: 20, fontWeight: 500, lineHeight: 1.5 }}>
                  Enter your email address and we'll send a password recovery code to your simulated alerts drawer.
                </p>
                
                <form onSubmit={handleForgotSubmit}>
                  <div className="form-group">
                    <label className="form-label-indigo" htmlFor="reset-email-input">✉ Registered Email</label>
                    <input 
                      type="email" 
                      id="reset-email-input" 
                      className="auth-input" 
                      placeholder="your-email@library.com" 
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      required 
                    />
                  </div>
                  <button type="submit" className="btn-purple-gradient" disabled={forgotLoading}>
                    {forgotLoading ? 'Generating Code...' : '🚀 Send Reset Code'}
                  </button>
                  <button 
                    type="button" 
                    className="btn-outline-purple" 
                    onClick={() => setAuthTab('login')}
                    style={{ marginTop: 12 }}
                  >
                    ⬅ Back to Login
                  </button>
                </form>
              </div>
            </>
          )}

          {/* RESET PASSWORD CARD (STEP 2) */}
          {authTab === 'reset-password' && (
            <>
              <div className="auth-header-gradient-indigo">
                <div className="auth-header-icon">🔑</div>
                <h2 className="auth-header-title">Reset Password</h2>
                <h3 className="auth-header-subtitle">Library Reset Service</h3>
              </div>
              <div className="auth-body-content">
                <div className="reset-steps-bar">
                  <div className="reset-step-badge active">1</div>
                  <div className="reset-step-badge active">2</div>
                </div>
                
                <div className="reset-criteria-box">
                  <div className="reset-criteria-item">
                    <span>✓ 6-Digit OTP Code fetched from simulated alerts</span>
                  </div>
                  <div className="reset-criteria-item">
                    <span>✓ New password exactly 5 characters</span>
                  </div>
                </div>
                {simulatedCode && (
                  <div className="simulator-code-display" style={{ background: 'rgba(255, 215, 0, 0.1)', border: '1px solid rgba(255, 215, 0, 0.3)', borderRadius: '12px', padding: '12px', marginBottom: '20px', textAlign: 'center' }}>
                    <span style={{ color: '#ffd700', fontSize: '14px', fontWeight: 'bold', letterSpacing: '0.5px' }}>🔑 SIMULATOR RESET CODE: {simulatedCode}</span>
                  </div>
                )}
                
                <form onSubmit={handleResetSubmit}>
                  <div className="form-group">
                    <label className="form-label-indigo" htmlFor="reset-otp-input">🔢 Verification OTP Code</label>
                    <input 
                      type="text" 
                      id="reset-otp-input" 
                      className="auth-input" 
                      placeholder="Enter 6-digit code" 
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label-indigo" htmlFor="reset-new-password">🔑 New Password</label>
                    <div className="auth-input-wrapper">
                      <input 
                        type={resetShowPass ? "text" : "password"} 
                        id="reset-new-password" 
                        className="auth-input" 
                        placeholder="Exactly 5 characters" 
                        value={resetNewPass}
                        maxLength="5"
                        onChange={(e) => setResetNewPass(e.target.value)}
                        required 
                      />
                      <button 
                        type="button" 
                        className="password-toggle-eye" 
                        onClick={() => setResetShowPass(!resetShowPass)}
                      >
                        {resetShowPass ? '🙈' : '👁'}
                      </button>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label-indigo" htmlFor="reset-confirm-password">🔑 Confirm New Password</label>
                    <input 
                      type="password" 
                      id="reset-confirm-password" 
                      className="auth-input" 
                      placeholder="Re-enter new password" 
                      value={resetConfirmPass}
                      onChange={(e) => setResetConfirmPass(e.target.value)}
                      required 
                    />
                  </div>
                  
                  <button type="submit" className="btn-purple-gradient" disabled={resetLoading}>
                    {resetLoading ? 'Saving changes...' : '✓ Update Password'}
                  </button>
                  <button 
                    type="button" 
                    className="btn-outline-purple" 
                    onClick={() => setAuthTab('login')}
                    style={{ marginTop: 12 }}
                  >
                    ⬅ Cancel & Return
                  </button>
                </form>
              </div>
            </>
          )}

          {/* QUICK DEMO SHORTCUTS */}
          {authTab === 'login' && (
            <div className="auth-demo-shortcuts" style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
              <h4 className="demo-title" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', fontWeight: 700, marginBottom: 12 }}>
                Quick Demo Portals
              </h4>
              <div className="demo-buttons-grid-3col">
                <button type="button" className="btn-demo-purple" onClick={() => fillDemoLogin('admin')}>🔑 Admin</button>
                <button type="button" className="btn-demo-purple" onClick={() => fillDemoLogin('librarian')}>📚 Staff</button>
                <button type="button" className="btn-demo-purple" onClick={() => fillDemoLogin('member')}>👤 Member</button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
