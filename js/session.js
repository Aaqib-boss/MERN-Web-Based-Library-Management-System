// js/session.js
// Session management: inactivity timeout (15 minutes) with warning toast

(() => {
  const INACTIVITY_LIMIT_MS = 15 * 60 * 1000; // 15 minutes
  const WARNING_BEFORE_MS = 60 * 1000; // 1 minute before timeout
  let inactivityTimer = null;
  let warningTimer = null;

  function resetTimers() {
    clearTimeout(inactivityTimer);
    clearTimeout(warningTimer);
    // Set warning first
    warningTimer = setTimeout(showWarning, INACTIVITY_LIMIT_MS - WARNING_BEFORE_MS);
    // Then logout
    inactivityTimer = setTimeout(logoutUser, INACTIVITY_LIMIT_MS);
  }

  function showWarning() {
    // Show a toast warning that session will expire soon
    const event = new CustomEvent('toast', { detail: { type: 'info', message: 'Your session will expire in 1 minute due to inactivity.' } });
    window.dispatchEvent(event);
  }

  function logoutUser() {
    // Perform logout actions defined in App.logout (if exists)
    if (window.App && typeof window.App.logout === 'function') {
      window.App.logout();
    } else {
      // Fallback: clear current user and reload
      DB.setCurrentUser(null);
      location.reload();
    }
  }

  // Attach activity listeners to reset timers on any user interaction
  ['click', 'keydown', 'mousemove', 'touchstart'].forEach(evt => {
    document.addEventListener(evt, resetTimers);
  });

  // Initialize timers on load
  resetTimers();
})();
