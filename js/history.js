// js/history.js
// Reading History management: track books read by member and display.

(function() {
  /**
   * Adds a book to the current user's reading history.
   * @param {string} bookId - ID of the book being marked as read.
   */
  function addToHistory(bookId) {
    const user = DB.getCurrentUser();
    if (!user) return;
    const books = DB.getBooks();
    const book = books.find(b => b.id === bookId);
    if (!book) return;
    // Ensure history array exists
    if (!user.readingHistory) user.readingHistory = [];
    // Avoid duplicate entries
    if (!user.readingHistory.some(entry => entry.bookId === bookId)) {
      user.readingHistory.push({
        bookId,
        title: book.title,
        author: book.author,
        readDate: new Date().toISOString()
      });
      // Persist changes
      const members = DB.getMembers();
      const member = members.find(m => m.id === user.id);
      if (member) {
        member.readingHistory = user.readingHistory;
        DB.saveMembers(members);
        DB.setCurrentUser(member);
        Toasts.success('Added to reading history');
      }
    }
  }

  /**
   * Renders the reading history UI for the logged-in member.
   * Assumes an element with id "history-list" exists.
   */
  function renderHistory() {
    const user = DB.getCurrentUser();
    if (!user) return;
    const container = document.getElementById('history-list');
    if (!container) return;
    const history = user.readingHistory || [];
    container.innerHTML = '';
    if (history.length === 0) {
      container.innerHTML = '<p class="text-muted">No reading history yet.</p>';
      return;
    }
    // Sort latest first
    const sorted = history.slice().sort((a, b) => new Date(b.readDate) - new Date(a.readDate));
    sorted.forEach(entry => {
      const div = document.createElement('div');
      div.className = 'history-item';
      div.innerHTML = `
        <h4 class="history-title">${entry.title}</h4>
        <p class="history-author">by ${entry.author}</p>
        <span class="history-date text-muted">Read on ${new Date(entry.readDate).toLocaleDateString()}</span>
      `;
      container.appendChild(div);
    });
  }

  // Expose globally for UI interaction
  window.History = {
    init: function() {
      // Initial render when profile tab opens or when needed
      renderHistory();
    },
    add: addToHistory,
    render: renderHistory
  };
})();
