// js/wishlist.js
// Wishlist management: allow members to save books for later.

(function() {
  /**
   * Adds a book to the current user's wishlist.
   * @param {string} bookId - ID of the book to add.
   */
  function addToWishlist(bookId) {
    const user = DB.getCurrentUser();
    if (!user) return;
    const books = DB.getBooks();
    const book = books.find(b => b.id === bookId);
    if (!book) return;
    if (!user.wishlist) user.wishlist = [];
    // Avoid duplicates
    if (user.wishlist.some(id => id === bookId)) {
      Toasts.info('Book already in wishlist');
      return;
    }
    user.wishlist.push(bookId);
    // Persist changes
    const members = DB.getMembers();
    const member = members.find(m => m.id === user.id);
    if (member) {
      member.wishlist = user.wishlist;
      DB.saveMembers(members);
      DB.setCurrentUser(member);
      Toasts.success('Added to wishlist');
    }
    renderWishlist();
  }

  /**
   * Removes a book from the current user's wishlist.
   * @param {string} bookId - ID of the book to remove.
   */
  function removeFromWishlist(bookId) {
    const user = DB.getCurrentUser();
    if (!user || !user.wishlist) return;
    const newList = user.wishlist.filter(id => id !== bookId);
    if (newList.length === user.wishlist.length) return; // not found
    user.wishlist = newList;
    const members = DB.getMembers();
    const member = members.find(m => m.id === user.id);
    if (member) {
      member.wishlist = newList;
      DB.saveMembers(members);
      DB.setCurrentUser(member);
      Toasts.success('Removed from wishlist');
    }
    renderWishlist();
  }

  /**
   * Renders the wishlist UI.
   * Expects a container element with id "wishlist-list".
   */
  function renderWishlist() {
    const user = DB.getCurrentUser();
    const container = document.getElementById('wishlist-list');
    if (!container) return;
    const wishlist = user?.wishlist || [];
    if (wishlist.length === 0) {
      container.innerHTML = '<p class="text-muted">Your wishlist is empty.</p>';
      return;
    }
    const books = DB.getBooks();
    const items = wishlist.map(id => books.find(b => b.id === id)).filter(Boolean);
    container.innerHTML = '';
    items.forEach(book => {
      const div = document.createElement('div');
      div.className = 'wishlist-item card';
      div.innerHTML = `
        <div class="card-body">
          <h5 class="card-title">${book.title}</h5>
          <p class="card-text">${book.author}</p>
          <button class="btn btn-sm btn-outline-danger" onclick="Wishlist.remove('${book.id}')">Remove</button>
        </div>`;
      container.appendChild(div);
    });
  }

  // Expose globally
  window.Wishlist = {
    init: function() {
      renderWishlist();
    },
    add: addToWishlist,
    remove: removeFromWishlist,
    render: renderWishlist
  };
})();
