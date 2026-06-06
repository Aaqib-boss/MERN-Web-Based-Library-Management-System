// js/reviews.js
// Review & Rating management for books.

(function() {
  /**
   * Adds a review for a book by the current user.
   * @param {string} bookId - ID of the book.
   * @param {number} rating - Rating value (1-5).
   * @param {string} comment - Optional comment text.
   */
  function addReview(bookId, rating, comment) {
    const user = DB.getCurrentUser();
    if (!user) return;
    if (rating < 1 || rating > 5) return;
    const books = DB.getBooks();
    const book = books.find(b => b.id === bookId);
    if (!book) return;
    // Ensure member review collection exists
    if (!user.reviews) user.reviews = [];
    // Remove any existing review for same book
    user.reviews = user.reviews.filter(r => r.bookId !== bookId);
    const newReview = {
      bookId,
      rating,
      comment: comment || '',
      date: new Date().toISOString()
    };
    user.reviews.push(newReview);
    // Persist changes
    const members = DB.getMembers();
    const member = members.find(m => m.id === user.id);
    if (member) {
      member.reviews = user.reviews;
      DB.saveMembers(members);
      DB.setCurrentUser(member);
      Toasts.success('Review added');
    }
    // Update book aggregate rating
    updateBookRating(bookId);
    renderReviews(bookId);
  }

  /**
   * Calculates and stores average rating for a book.
   * @param {string} bookId - ID of the book.
   */
  function updateBookRating(bookId) {
    const books = DB.getBooks();
    const book = books.find(b => b.id === bookId);
    if (!book) return;
    // Gather all reviews across members
    const allMembers = DB.getMembers();
    const allReviews = [];
    allMembers.forEach(m => {
      if (m.reviews) {
        m.reviews.forEach(r => {
          if (r.bookId === bookId) allReviews.push(r.rating);
        });
      }
    });
    if (allReviews.length === 0) {
      book.avgRating = 0;
    } else {
      const sum = allReviews.reduce((a, b) => a + b, 0);
      book.avgRating = (sum / allReviews.length).toFixed(1);
    }
    DB.saveBooks(books);
  }

  /**
   * Renders the reviews UI for a given book.
   * Expects container with id `reviews-list-<bookId>`.
   */
  function renderReviews(bookId) {
    const container = document.getElementById(`reviews-list-${bookId}`);
    if (!container) return;
    const members = DB.getMembers();
    const reviews = [];
    members.forEach(m => {
      if (m.reviews) {
        m.reviews.filter(r => r.bookId === bookId).forEach(r => {
          reviews.push({
            reviewer: m.name,
            rating: r.rating,
            comment: r.comment,
            date: r.date
          });
        });
      }
    });
    if (reviews.length === 0) {
      container.innerHTML = '<p class="text-muted">No reviews yet.</p>';
      return;
    }
    // Sort newest first
    const sorted = reviews.slice().sort((a, b) => new Date(b.date) - new Date(a.date));
    container.innerHTML = '';
    sorted.forEach(r => {
      const div = document.createElement('div');
      div.className = 'review-item';
      div.innerHTML = `
        <strong>${r.reviewer}</strong> <span class="rating">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
        <p class="comment">${r.comment}</p>
        <small class="text-muted">${new Date(r.date).toLocaleDateString()}</small>
      `;
      container.appendChild(div);
    });
  }

  // Expose globally
  window.Reviews = {
    add: addReview,
    render: renderReviews,
    updateBookRating: updateBookRating
  };
})();
