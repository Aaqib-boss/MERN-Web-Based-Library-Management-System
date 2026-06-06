// js/auth.js
// Authentication and session management for Apex Library System

const SESSION_TIMEOUT_MINUTES = 15; // 15 minute inactivity timeout
let sessionTimer = null;

/**
 * Initialize authentication listeners and session timer.
 */
function initAuth() {
    // Attach form submit handlers
    const loginForm = document.getElementById('form-login');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    const registerForm = document.getElementById('form-register');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    // Logout button
    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', confirmLogout);
    }
    // Reset session timer on user activity
    ['click', 'keydown', 'mousemove', 'scroll'].forEach(event => {
        document.addEventListener(event, resetSessionTimer);
    });
    // Start timer on load if user is logged in
    if (DB.getCurrentUser()) {
        startSessionTimer();
    }
}

/**
 * Handle login form submission.
 */
function handleLogin(event) {
    event.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const members = DB.getMembers();
    const user = members.find(m => m.username === username && m.password === password);
    if (user) {
        DB.setCurrentUser(user);
        Toasts.success('Login successful!');
        App.loadApp(); // proceed to main app UI
        startSessionTimer();
    } else {
        Toasts.error('Invalid credentials.');
    }
}

/**
 * Handle registration form submission.
 */
function handleRegister(event) {
    event.preventDefault();
    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const username = document.getElementById('register-username').value.trim();
    const password = document.getElementById('register-password').value;
    // Simple validation
    if (!name || !email || !username || !password) {
        Toasts.error('Please fill in all fields.');
        return;
    }
    const members = DB.getMembers();
    if (members.some(m => m.username === username || m.email === email)) {
        Toasts.error('Username or email already exists.');
        return;
    }
    const newMember = {
        id: DB.generateId('M', members),
        name,
        email,
        username,
        password,
        role: 'member',
        registeredDate: new Date().toISOString(),
        status: 'active',
        avatar: '',
        phone: '',
        address: '',
        wishlist: [],
        readingHistory: [],
        reviews: [],
        renewalsCount: 0
    };
    members.push(newMember);
    DB.saveMembers(members);
    EmailSimulator.sendWelcome(newMember);
    Toasts.success('Account created! You can now log in.');
    // Switch back to login tab
    toggleAuthTab('login');
}

/**
 * Change password flow – expects old, new, confirm inputs present in a modal.
 */
function changePassword(oldPwd, newPwd, confirmPwd) {
    const currentUser = DB.getCurrentUser();
    if (!currentUser) {
        Toasts.error('Not logged in.');
        return;
    }
    if (oldPwd !== currentUser.password) {
        Toasts.error('Current password is incorrect.');
        return;
    }
    if (newPwd !== confirmPwd) {
        Toasts.error('New passwords do not match.');
        return;
    }
    if (newPwd.length < 3 || newPwd.length > 5) {
        Toasts.error('Password must be between 3 and 5 characters.');
        return;
    }
    // Update password
    const members = DB.getMembers();
    const member = members.find(m => m.id === currentUser.id);
    if (member) {
        member.password = newPwd;
        DB.saveMembers(members);
        // Update current user cache
        DB.setCurrentUser(member);
        Toasts.success('Password changed successfully.');
    }
}

/**
 * Forgot password simulation – sends a reset link via EmailSimulator (simple toast for demo).
 */
function forgotPassword(email) {
    const members = DB.getMembers();
    const member = members.find(m => m.email === email);
    if (!member) {
        Toasts.error('No account found with that email.');
        return;
    }
    // Generate a mock reset token (random string)
    const token = Math.random().toString(36).substr(2, 8).toUpperCase();
    const resetLink = `https://example.com/reset-password?token=${token}&user=${member.id}`;
    const subject = 'Password Reset Request';
    const body = `Dear ${member.name},\\n\\nWe received a request to reset your password. Click the link below to set a new password (simulated):\\n${resetLink}\\n\\nIf you did not request this, please ignore this email.\\n\\nBest regards,\\nApex Library Team`;
    EmailSimulator.send(email, member.name, subject, body, 'info');
    Toasts.info('Password reset email simulated.');
}

/**
 * Confirm logout with modal dialog.
 */
function confirmLogout() {
    // Simple confirmation using native confirm (could be replaced with modal UI)
    if (confirm('Are you sure you want to logout?')) {
        logout();
    }
}

/**
 * Logout the current user.
 */
function logout() {
    DB.setCurrentUser(null);
    // Clear UI and go back to auth screen
    App.showAuthScreen();
    clearSessionTimer();
    Toasts.success('Logged out successfully.');
}

/**
 * Session timeout handling – shows warning toast and logs out after timeout.
 */
function startSessionTimer() {
    clearSessionTimer();
    const timeoutMs = SESSION_TIMEOUT_MINUTES * 60 * 1000;
    sessionTimer = setTimeout(() => {
        Toasts.warning('Session timed out due to inactivity. Logging out.');
        logout();
    }, timeoutMs);
}

function resetSessionTimer() {
    if (DB.getCurrentUser()) {
        startSessionTimer();
    }
}

function clearSessionTimer() {
    if (sessionTimer) {
        clearTimeout(sessionTimer);
        sessionTimer = null;
    }
}

// Expose functions globally for UI usage
window.Auth = {
    init: initAuth,
    changePassword,
    forgotPassword,
    logout,
    confirmLogout
};
