import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { addReservation, getReservations, addReturnRequest, getReturnRequests } from '../utils/libraryStorage';

export const DashboardMember = () => {
  const { user, getAuthHeaders, API_BASE_URL, simulatedDate, showToast, settings } = useAuth();
  const isFirstRender = useRef(true);

  // Helper to check if a feature is enabled
  const isFeatureEnabled = (featureId) => {
    if (!settings || !settings.features) return false;
    const f = settings.features.find(item => item.id === featureId);
    return f ? f.enabled !== false : false;
  };

  // 1. Dynamic ratings & reviews states
  const [selectedBookForReviews, setSelectedBookForReviews] = useState(null);
  const [bookReviews, setBookReviews] = useState([]);
  const [userReviewRating, setUserReviewRating] = useState(5);
  const [userReviewComment, setUserReviewComment] = useState('');

  const loadBookReviews = (bookId) => {
    try {
      const saved = localStorage.getItem(`reviews_${bookId}`);
      const list = saved ? JSON.parse(saved) : [
        { name: 'Alice Smith', rating: 5, comment: 'An absolute masterpiece! Highly recommended for book clubs.', date: '2026-04-12T10:00:00.000Z' },
        { name: 'David Jones', rating: 4, comment: 'Very well structured and easy to follow.', date: '2026-05-01T14:30:00.000Z' }
      ];
      setBookReviews(list);
    } catch (e) {
      setBookReviews([]);
    }
  };

  const handleOpenReviews = (book) => {
    setSelectedBookForReviews(book);
    loadBookReviews(book._id);
  };

  const handleAddReview = (e) => {
    e.preventDefault();
    if (!userReviewComment.trim()) {
      showToast('Please write a comment', 'error');
      return;
    }
    const newReview = {
      name: user.name,
      rating: userReviewRating,
      comment: userReviewComment,
      date: new Date().toISOString()
    };
    const updated = [newReview, ...bookReviews];
    setBookReviews(updated);
    localStorage.setItem(`reviews_${selectedBookForReviews._id}`, JSON.stringify(updated));
    setUserReviewComment('');
    setUserReviewRating(5);
    showToast('Thank you! Review posted successfully.', 'success');
  };

  // 2. Dynamic eBook states & mock text chapters
  const [selectedBookForPreview, setSelectedBookForPreview] = useState(null);
  const [currentEbookPage, setCurrentEbookPage] = useState(1);

  const getEbookChapters = (bookTitle) => {
    return [
      {
        chapter: 'Chapter 1: The Gateway of Discovery',
        text: `The air inside the great repository was thick with the scent of aged parchment and leather bindings. Every column of shelving stretched high toward vaulting ceilings, lost in shadows. For generations, this place had stood as a silent witness to the rise and fall of great empires, housing the thoughts, struggles, and triumphs of humanity.\n\nHe stepped forward, his boots clicking softly on the polished stone floor. In his hand, he held a single brass key. The key to the locked archive. What lay beyond those heavy oak doors was more than mere history—it was a truth that would alter the course of their lives forever.\n\n"You should not be here," a voice whispered from the darkness of Aisle 4.`
      },
      {
        chapter: 'Chapter 2: Deciphering the Runes',
        text: `As the dust settled, the ledger lay open under the pale beam of his lantern. The writing was not in any tongue he recognized, yet there was a strange, rhythmic familiarity to the strokes. He traced his fingers over the gold-embossed margins, feeling a faint, warm vibration.\n\n"It is a map," he muttered to himself, his breath fogging in the chill night air. "Not of land, but of memory."\n\nEach page turned revealed a new layer of geometric charts and planetary alignments. The ancient keepers had not merely written records; they had woven a complex tapestry of coordinates that matched the stars above the library roof.`
      },
      {
        chapter: 'Chapter 3: The Library\'s Secret',
        text: `With a sudden, metallic click, the secret wall partition slid back, revealing a spiral staircase winding down into the core of the foundations. The scent of ozone and cold water wafted up. From somewhere deep below, he could hear a low hum like a heartbeat.\n\nHe hesitated, then descended. The steps were worn smooth by centuries of footsteps. At the bottom, in a room illuminated by glowing blue crystals, sat a single podium. Atop it sat a mechanical device, its gear-wheels turning in absolute silence.`
      }
    ];
  };

  // 3. Dynamic room bookings states & handlers
  const [roomBookings, setRoomBookings] = useState(() => {
    try {
      const saved = localStorage.getItem('all_room_bookings');
      const all = saved ? JSON.parse(saved) : [];
      return all.filter(b => b.userId === user.id);
    } catch (e) {
      return [];
    }
  });
  const [selectedRoom, setSelectedRoom] = useState('Private Study Pod A');
  const [bookingDate, setBookingDate] = useState(() => simulatedDate);
  const [bookingTimeSlot, setBookingTimeSlot] = useState('09:00 AM - 11:00 AM');

  // Member reservation & return request state
  const [myReservations, setMyReservations] = useState([]);
  const [returnRequests, setReturnRequests] = useState([]);

  const fetchMyReservations = () => {
    const list = getReservations().filter(r => r.userId === user.id);
    setMyReservations(list);
  };

  const fetchReturnRequests = () => {
    const list = getReturnRequests().filter(r => r.userId === user.id);
    setReturnRequests(list);
  };

  const handleReturnBook = async (loan) => {
    if (!loan) return;
    try {
      showToast('Processing return...', 'info');
      const res = await fetch(`${API_BASE_URL}/loans/return`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          loanId: loan._id,
          simulatedDate
        })
      });
      const data = await res.json();
      if (res.ok) {
        if (data.fineAmount > 0) {
          showToast(`Book returned successfully! Late fine calculated: $${data.fineAmount.toFixed(2)}`, 'warning');
          // Automatically open the payment modal for this loan
          handleOpenPayFine(data.loan || loan);
        } else {
          showToast('Book returned successfully with zero fines!', 'success');
        }
        fetchLoans();
        fetchDashboardMetrics();
      } else {
        showToast(data.message || 'Failed to return book', 'error');
      }
    } catch (err) {
      showToast('Error returning book', 'error');
    }
  };

  const handleBookRoom = (e) => {
    e.preventDefault();
    if (!bookingDate) {
      showToast('Please select a date', 'error');
      return;
    }
    // Prevent space double-booking globally across all users for confirmed or pending requests
    const saved = localStorage.getItem('all_room_bookings');
    const all = saved ? JSON.parse(saved) : [];
    const isDoubleBooked = all.some(
      (b) => b.room === selectedRoom && b.date === bookingDate && b.timeSlot === bookingTimeSlot && (b.status === 'Confirmed' || b.status === 'Pending')
    );
    if (isDoubleBooked) {
      showToast(`${selectedRoom} is already requested or reserved for ${bookingDate} at ${bookingTimeSlot}!`, 'error');
      return;
    }
    const newBooking = {
      id: `booking-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      room: selectedRoom,
      date: bookingDate,
      timeSlot: bookingTimeSlot,
      status: 'Pending',
      createdAt: new Date().toISOString()
    };
    const updatedGlobal = [newBooking, ...all];
    localStorage.setItem('all_room_bookings', JSON.stringify(updatedGlobal));
    setRoomBookings(updatedGlobal.filter(b => b.userId === user.id));
    showToast(`Request submitted for ${selectedRoom}! Waiting for approval.`, 'success');
  };

  const handleCancelRoomBooking = (id) => {
    if (!window.confirm('Cancel this room reservation?')) return;
    const saved = localStorage.getItem('all_room_bookings');
    const all = saved ? JSON.parse(saved) : [];
    const updatedGlobal = all.filter(b => b.id !== id);
    localStorage.setItem('all_room_bookings', JSON.stringify(updatedGlobal));
    setRoomBookings(updatedGlobal.filter(b => b.userId === user.id));
    showToast('Room booking cancelled successfully.', 'info');
  };

  // 4. Dynamic fine payment states & handlers
  const [activePayFineLoan, setActivePayFineLoan] = useState(null);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [isPayingFine, setIsPayingFine] = useState(false);

  const handleOpenPayFine = (loan) => {
    setActivePayFineLoan(loan);
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
  };

  const handlePayFineSubmit = async (e) => {
    e.preventDefault();
    const cleanCard = cardNumber.replace(/\s/g, '');
    if (cleanCard.length < 16 || cardExpiry.length < 5 || cardCvv.length < 3) {
      showToast('Please enter valid 16-digit card, expiry, and CVV codes.', 'error');
      return;
    }
    setIsPayingFine(true);
    try {
      const res = await fetch(`${API_BASE_URL}/loans/pay-fine`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          loanId: activePayFineLoan._id,
          paymentAmount: activePayFineLoan.fineAmount
        })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Fine of $${activePayFineLoan.fineAmount.toFixed(2)} paid successfully!`, 'success');
        setActivePayFineLoan(null);
        fetchLoans();
        fetchDashboardMetrics();
      } else {
        showToast(data.message || 'Payment failed', 'error');
      }
    } catch (err) {
      showToast('Payment processing error', 'error');
    } finally {
      setIsPayingFine(false);
    }
  };

  // Helper to prefix local uploads
  const getBookCoverUrl = (coverImage) => {
    if (!coverImage) return '';
    if (coverImage.startsWith('http://') || coverImage.startsWith('https://') || coverImage.startsWith('data:')) {
      return coverImage;
    }
    return `http://localhost:5000${coverImage}`;
  };
  
  // Dashboard Analytics States
  const [metrics, setMetrics] = useState({
    borrowedBooks: 0,
    pendingFines: 0,
    activeHolds: 0,
    availabilityRatio: 0
  });
  const [upcomingLoans, setUpcomingLoans] = useState([]);
  const [recentBooks, setRecentBooks] = useState([]);

  // Catalog States
  const [books, setBooks] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [catalogLoading, setCatalogLoading] = useState(false);

  // Lists States
  const [loans, setLoans] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loansLoading, setLoansLoading] = useState(false);
  const [resLoading, setResLoading] = useState(false);

  // Membership Card Dialog toggle
  const [showCardModal, setShowCardModal] = useState(false);

  // Load datasets on startup
  useEffect(() => {
    fetchDashboardMetrics();
    fetchLoans();
    fetchReservations(); // existing holds
    fetchMyReservations();
    fetchReturnRequests();
  }, []);

  // Handle afterprint cleanup for borrowing history prints
  useEffect(() => {
    const handleAfterPrint = () => {
      document.body.classList.remove('printing-borrowing-history');
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  // Fetch catalog on search parameters changes
  useEffect(() => {
    fetchCatalog();
  }, [currentPage, categoryFilter, statusFilter]);

  // Trigger search on input change
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const delayDebounceFn = setTimeout(() => {
      setCurrentPage(1);
      fetchCatalog();
    }, 400);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const fetchDashboardMetrics = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/dashboard`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success) {
        setMetrics(data.metrics);
        setUpcomingLoans(data.upcomingLoans || []);
        setRecentBooks(data.recentBooks || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCatalog = async () => {
    setCatalogLoading(true);
    try {
      const url = `${API_BASE_URL}/books?page=${currentPage}&limit=6&search=${searchQuery}&category=${categoryFilter}&availability=${statusFilter}`;
      const res = await fetch(url, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) {
        setBooks(data.books);
        setTotalPages(data.totalPages);
      }
    } catch (err) {
      console.error(err);
      showToast('Error loading books catalog', 'error');
    } finally {
      setCatalogLoading(false);
    }
  };

  const fetchLoans = async () => {
    setLoansLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/loans`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) {
        setLoans(data.loans);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoansLoading(false);
    }
  };

  const fetchReservations = async () => {
    setResLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/reservations`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) {
        setReservations(data.reservations);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setResLoading(false);
    }
  };

  // Place Hold Reservation on out-of-stock book
  const handlePlaceHold = async (bookId, title) => {
    try {
      const res = await fetch(`${API_BASE_URL}/reservations/reserve`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ bookId })
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Failed to place hold');

      showToast(`Hold successfully placed for "${title}"! We will alert you on return.`, 'success');
      
      // Refresh details
      fetchCatalog();
      fetchReservations();
      fetchDashboardMetrics();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Cancel hold request
  const handleCancelHold = async (reservationId) => {
    if (!window.confirm('Cancel this hold request?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/reservations/cancel/${reservationId}`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Failed to cancel hold');

      showToast('Hold request cancelled', 'success');
      fetchReservations();
      fetchDashboardMetrics();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Print borrowing history ledger
  const handlePrintBorrowHistory = () => {
    document.body.classList.add('printing-borrowing-history');
    setTimeout(() => {
      window.print();
    }, 50);
  };

  // Google QR Code generator API URL
  const getQRCodeUrl = (memberId) => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${memberId}`;
  };

  return (
    <div className="tab-panel">
      {/* 1. MEMBER PERSONAL STATS */}
      <div className="dashboard-grid member-only">
        <div className="stat-card">
          <div className="stat-icon stat-icon-blue">📖</div>
          <div className="stat-details">
            <span className="stat-label">Borrowed Books</span>
            <span className="stat-number">{metrics.borrowedBooks}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon stat-icon-red">💰</div>
          <div className="stat-details" style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
            <span className="stat-label">Pending Fines</span>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
              <span className="stat-number">${metrics.pendingFines.toFixed(2)}</span>
              {isFeatureEnabled('fines') && metrics.pendingFines > 0 && (
                <button
                  className="btn btn-primary btn-sm"
                  style={{ padding: '4px 8px', fontSize: 11, fontWeight: 600 }}
                  onClick={() => {
                    const unpaidLoan = loans.find(l => l.fineAmount > 0 && l.fineStatus === 'unpaid');
                    if (unpaidLoan) {
                      handleOpenPayFine(unpaidLoan);
                    } else {
                      showToast('Unable to find an unpaid loan transaction to pay against. Contact support.', 'error');
                    }
                  }}
                >
                  💳 Pay Fines
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon stat-icon-yellow">⏳</div>
          <div className="stat-details">
            <span className="stat-label">Active Holds</span>
            <span className="stat-number">{metrics.activeHolds}</span>
          </div>
        </div>
      </div>

      {/* ACTIVE ADD-ONS PORTAL */}
      {settings && settings.features && settings.features.filter(f => !f.isSystem && f.enabled !== false).length > 0 && (
        <div className="addons-panel-container">
          <h4 className="addons-panel-title">
            <span>✨</span> Active System Add-ons (Enabled by Admin)
          </h4>
          <div className="addons-grid">
            {settings.features.filter(f => !f.isSystem && f.enabled !== false).map(f => (
              <div key={f.id} className="addon-card">
                <strong className="addon-card-name">{f.name}</strong>
                <span className="addon-card-desc">{f.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. ANALYTICS SPLIT (UPCOMING DEADLINES & RATIOS) */}
      <div className="analytics-grid">
        {/* Deadlines list */}
        <section className="panel-card">
          <div className="panel-header">
            <h3 className="panel-title">Upcoming Loan Return Deadlines</h3>
          </div>
          <div className="chart-container" style={{ gap: 12 }}>
            {upcomingLoans.length === 0 ? (
              <p className="text-muted" style={{ fontSize: 13, padding: '10px 0' }}>
                No active loans pending return. Check out books in the catalog!
              </p>
            ) : (
              upcomingLoans.map((loan, idx) => {
                const isOverdue = new Date(loan.dueDate) < new Date(simulatedDate);
                return (
                  <div className="recent-book-card" key={idx} style={{ borderLeft: isOverdue ? '4px solid var(--danger)' : '1px solid var(--border-color)' }}>
                    <div className="recent-book-cover-container">
                      {loan.bookId && (loan.bookId.coverImage || loan.bookId.coverUrl) ? (
                        <>
                          <img 
                            src={getBookCoverUrl(loan.bookId.coverImage || loan.bookId.coverUrl)} 
                            alt="Cover" 
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.nextSibling.style.display = 'flex';
                            }}
                          />
                          <div className="recent-book-cover-placeholder" style={{ display: 'none' }}>📖</div>
                        </>
                      ) : (
                        <div className="recent-book-cover-placeholder">📖</div>
                      )}
                    </div>
                    <div className="recent-book-details">
                      <span className="recent-book-title">{loan.bookId ? loan.bookId.title : 'Deleted Book'}</span>
                      <span className="recent-book-author">By {loan.bookId ? loan.bookId.author : '—'}</span>
                      <span className="recent-book-deadline" style={{ color: isOverdue ? 'var(--danger)' : 'var(--text-muted)' }}>
                        {isOverdue ? '⚠️ OVERDUE' : '⏳ Due'}: {new Date(loan.dueDate).toDateString()}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Global library availability ratio circle */}
        <section className="panel-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div className="panel-header" style={{ alignSelf: 'stretch' }}>
            <h3 className="panel-title">Library Ratio</h3>
          </div>
          <div className="circle-progress-wrapper">
            <div className="progress-ring">
              <svg className="progress-ring-svg" width="150" height="150">
                <circle className="progress-ring-circle-bg" cx="75" cy="75" r="60"></circle>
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
                <div className="progress-label">Available</div>
              </div>
            </div>
          </div>
          {user && (
            <button 
              className="btn btn-primary btn-sm w-100" 
              style={{ marginTop: 20 }}
              onClick={() => setShowCardModal(true)}
            >
              🪪 Show Membership Card
            </button>
          )}
        </section>
      </div>

      {/* SECTION 3: BOOKS SEARCH CATALOG */}
      <div className="panel-card w-100" style={{ marginBottom: 32 }}>
        <div className="panel-header">
          <h3 className="panel-title">Search Books Catalog</h3>
        </div>

        {/* Filters */}
        <div className="catalog-filter-bar" style={{ padding: '12px 16px', marginBottom: 24 }}>
          <div className="filter-group">
            <input 
              type="text" 
              className="form-control-inline" 
              style={{ width: 250 }} 
              placeholder="Search title, author, ISBN..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            
            <select 
              className="form-control-inline"
              value={categoryFilter}
              onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
            >
              <option value="All">All Categories</option>
              <option value="Technology">Technology</option>
              <option value="Fantasy">Fantasy</option>
              <option value="Fiction">Fiction</option>
              <option value="Science">Science</option>
              <option value="Biography">Biography</option>
            </select>

            <select 
              className="form-control-inline"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            >
              <option value="All">All Availability</option>
              <option value="Available">Available Copies Only</option>
              <option value="Out of Stock">Out of Stock / Holds Only</option>
            </select>
          </div>
        </div>

        {catalogLoading ? (
          <div style={{ minHeight: '580px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <p style={{ textAlign: 'center', margin: 0 }}>Loading books...</p>
          </div>
        ) : (
          <>
            <div className="catalog-grid">
              {books.length === 0 ? (
                <div style={{ gridColumn: 'span 3', textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                  No books found in catalog.
                </div>
              ) : (
                books.map((book) => (
                  <div className="book-card" key={book._id}>
                    <div className="book-card-cover-container">
                      {book.coverImage || book.coverUrl ? (
                        <>
                          <img 
                            src={getBookCoverUrl(book.coverImage || book.coverUrl)} 
                            className="book-card-cover-img" 
                            alt="Cover"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.nextSibling.style.display = 'flex';
                            }}
                          />
                          <div className="book-card-cover-fallback-failed">
                            <span style={{ fontSize: 32, marginBottom: 8 }}>📖</span>
                            <span style={{ fontSize: 11, textAlign: 'center', padding: '0 8px' }}>{book.title}</span>
                          </div>
                        </>
                      ) : (
                        <div className="book-card-cover-fallback">
                          {book.title}
                        </div>
                      )}
                    </div>
                    
                    <div className="book-card-body">
                      <div className="book-card-header">
                        <span className="book-card-genre">{book.category}</span>
                        <span className={`badge ${book.availableCopies > 0 ? 'badge-success' : 'badge-danger'}`}>
                          {book.availableCopies > 0 ? `In Stock (${book.availableCopies})` : 'Out of Stock'}
                        </span>
                      </div>
                      <h4 className="book-card-title" title={book.title}>{book.title}</h4>
                      <span className="book-card-author">By {book.author}</span>
                      <span className="book-card-isbn">ISBN: {book.isbn} • Rack {book.rackNumber}</span>
                      <p className="book-card-desc">{book.description || 'No description provided.'}</p>
                      
                      <div className="book-card-actions" style={{ marginTop: 'auto', paddingTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        <button 
                          className="btn btn-primary btn-sm"
                          onClick={() => handlePlaceHold(book._id, book.title)}
                          style={{ flexGrow: 1 }}
                        >
                          {book.availableCopies > 0 ? '📘 Request Book' : '⏳ Reserve / Place Hold'}
                        </button>
                        {isFeatureEnabled('ebooks') && (
                          <button 
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setSelectedBookForPreview(book);
                              setCurrentEbookPage(1);
                            }}
                            style={{ display: 'flex', alignItems: 'center', gap: 4 }}
                          >
                            📖 Read
                          </button>
                        )}
                        {isFeatureEnabled('reviews') && (
                          <button 
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleOpenReviews(book)}
                            style={{ display: 'flex', alignItems: 'center', gap: 4 }}
                          >
                            💬 Reviews
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="pagination-container">
                <button 
                  className="btn-pagination" 
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => prev - 1)}
                >
                  &lt;
                </button>
                {[...Array(totalPages)].map((_, i) => (
                  <button 
                    key={i}
                    className={`btn-pagination ${currentPage === i + 1 ? 'active' : ''}`}
                    onClick={() => setCurrentPage(i + 1)}
                  >
                    {i + 1}
                  </button>
                ))}
                <button 
                  className="btn-pagination" 
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => prev + 1)}
                >
                  &gt;
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* SECTION 4: MY BORROWING HISTORY LEDGER */}
      <div className="panel-card w-100 borrowing-history-panel" style={{ marginBottom: 32 }}>
        <div className="panel-header">
          <h3 className="panel-title">My Loan Transactions History</h3>
          <button className="btn btn-outline-primary btn-sm btn-print-borrowing-card" onClick={handlePrintBorrowHistory}>
            🖨️ Print Borrowing Card
          </button>
        </div>
        
        {loansLoading ? (
          <p style={{ textAlign: 'center', padding: '20px 0' }}>Loading history...</p>
        ) : (
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Book Title</th>
                  <th>ISBN</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Return Date</th>
                  <th>Fine / Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loans.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      You have not borrowed any books yet.
                    </td>
                  </tr>
                ) : (
                  loans.map((loan) => {
                    const returnReq = returnRequests.find(r => r.loanId === loan._id && r.status === 'Pending');
                    return (
                      <tr key={loan._id}>
                        <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{loan._id}</td>
                        <td style={{ fontWeight: 600 }}>{loan.bookId ? loan.bookId.title : 'Deleted Book'}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{loan.bookId ? loan.bookId.isbn : '—'}</td>
                        <td>{new Date(loan.issueDate).toLocaleDateString()}</td>
                        <td>{new Date(loan.dueDate).toLocaleDateString()}</td>
                        <td>{loan.returnDate ? new Date(loan.returnDate).toLocaleDateString() : '—'}</td>
                        <td>
                          {loan.status === 'issued' && <span className="badge badge-primary">Issued</span>}
                          {loan.status === 'returned' && <span className="badge badge-success">Returned</span>}
                          {loan.status === 'overdue' && <span className="badge badge-danger">Overdue</span>}
                          
                           {loan.fineAmount > 0 && (
                            <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <span className={`badge ${loan.fineStatus === 'paid' ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: 10, alignSelf: 'flex-start' }}>
                                {loan.fineStatus === 'paid' ? 'Paid' : 'Unpaid'}: ${loan.fineAmount.toFixed(2)}
                              </span>
                              {isFeatureEnabled('fines') && loan.fineStatus === 'unpaid' && (
                                <button
                                  className="btn btn-primary"
                                  style={{ fontSize: 10, padding: '2px 6px', alignSelf: 'flex-start', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600 }}
                                  onClick={() => handleOpenPayFine(loan)}
                                >
                                  💳 Pay Fine
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                        <td>
                          {loan.status !== 'returned' ? (
                            <button
                              className="btn btn-outline-primary btn-sm"
                              style={{ padding: '4px 8px', fontSize: 11 }}
                              onClick={() => handleReturnBook(loan)}
                            >
                              🔄 Return Book
                            </button>
                          ) : (
                            <span className="text-muted" style={{ fontSize: 11 }}>Completed</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* DYNAMIC COMPONENT: STUDY SPACE BOOKING */}
      {isFeatureEnabled('rooms') && (
        <div className="panel-card w-100" style={{ marginBottom: 32 }}>
          <div className="panel-header">
            <h3 className="panel-title">🏢 Study Space & Desks Reservation</h3>
          </div>
          <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 20 }}>
            <form onSubmit={handleBookRoom} style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end', background: 'var(--bg-main)', padding: 16, borderRadius: 12, border: '1px solid var(--border-color)' }}>
              <div className="form-group" style={{ marginBottom: 0, flex: '1 1 200px' }}>
                <label className="form-label">Select Room / Desk</label>
                <select 
                  className="form-control" 
                  value={selectedRoom} 
                  onChange={(e) => setSelectedRoom(e.target.value)}
                >
                  <option value="Private Study Pod A">Private Study Pod A</option>
                  <option value="Private Study Pod B">Private Study Pod B</option>
                  <option value="Collaborative Room C">Collaborative Room C</option>
                  <option value="Silent Zone Desk 10">Silent Zone Desk 10</option>
                  <option value="Silent Zone Desk 11">Silent Zone Desk 11</option>
                  <option value="Tech Lab Computer 3">Tech Lab Computer 3</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0, flex: '1 1 150px' }}>
                <label className="form-label">Date</label>
                <input 
                  type="date" 
                  className="form-control" 
                  value={bookingDate} 
                  onChange={(e) => setBookingDate(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0, flex: '1 1 200px' }}>
                <label className="form-label">Time Slot</label>
                <select 
                  className="form-control" 
                  value={bookingTimeSlot} 
                  onChange={(e) => setBookingTimeSlot(e.target.value)}
                >
                  <option value="09:00 AM - 11:00 AM">09:00 AM - 11:00 AM</option>
                  <option value="11:00 AM - 01:00 PM">11:00 AM - 01:00 PM</option>
                  <option value="01:00 PM - 03:00 PM">01:00 PM - 03:00 PM</option>
                  <option value="03:00 PM - 05:00 PM">03:00 PM - 05:00 PM</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary" style={{ height: '42px', fontWeight: 600 }}>
                Book Space
              </button>
            </form>

            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>My Active Reservations</h4>
              {roomBookings.length === 0 ? (
                <p className="text-muted" style={{ fontSize: 13 }}>No active room or desk reservations. Reserve one above!</p>
              ) : (
                <div className="table-responsive">
                  <table className="custom-table" style={{ background: 'var(--bg-main)' }}>
                    <thead>
                      <tr>
                        <th>Resource</th>
                        <th>Reservation Date</th>
                        <th>Time Slot</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {roomBookings.map((b) => (
                        <tr key={b.id}>
                          <td style={{ fontWeight: 600 }}>{b.room}</td>
                          <td>{b.date}</td>
                          <td>{b.timeSlot}</td>
                          <td>
                            <span className={`badge ${
                              b.status === 'Confirmed' 
                                ? 'badge-success' 
                                : b.status === 'Pending' 
                                  ? 'badge-secondary' 
                                  : 'badge-danger'
                            }`} style={{ textTransform: 'capitalize' }}>
                              {b.status || 'Pending'}
                            </span>
                          </td>
                          <td>
                            <button 
                              type="button" 
                              className="btn btn-outline-danger btn-sm"
                              style={{ padding: '2px 8px', fontSize: 11 }}
                              onClick={() => handleCancelRoomBooking(b.id)}
                            >
                              Cancel
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 5: MY RESERVATION HOLDS */}
      <div className="panel-card w-100">
        <div className="panel-header">
          <h3 className="panel-title">My Hold Queue Requests</h3>
        </div>
        
        {resLoading ? (
          <p style={{ textAlign: 'center', padding: '20px 0' }}>Loading holds...</p>
        ) : (
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Hold ID</th>
                  <th>Book Title</th>
                  <th>ISBN</th>
                  <th>Hold Date</th>
                  <th>Hold Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {reservations.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                      No active hold reservations.
                    </td>
                  </tr>
                ) : (
                  reservations.map((resv) => (
                    <tr key={resv._id}>
                      <td style={{ fontFamily: 'monospace', fontSize: 11 }}>
                        {resv._id.length > 10 ? `${resv._id.substring(0, 10)}...` : resv._id}
                      </td>
                      <td style={{ fontWeight: 600 }}>{resv.bookId ? resv.bookId.title : 'Deleted Book'}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{resv.bookId ? resv.bookId.isbn : '—'}</td>
                      <td>{new Date(resv.reservationDate).toLocaleDateString()}</td>
                      <td>
                        <span className={`badge ${resv.status === 'pending' ? 'badge-secondary' : resv.status === 'active' ? 'badge-success' : 'badge-danger'}`} style={{ textTransform: 'capitalize' }}>
                          {resv.status}
                        </span>
                      </td>
                      <td>
                        {resv.status === 'pending' || resv.status === 'active' ? (
                          <button 
                            className="btn btn-outline-danger btn-sm" 
                            style={{ padding: '4px 8px' }}
                            onClick={() => handleCancelHold(resv._id)}
                          >
                            Cancel Hold
                          </button>
                        ) : (
                          <span className="text-muted" style={{ fontSize: 12 }}>Archived</span>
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

      {/* MODAL: GENERATE DIGITAL MEMBERSHIP CARD */}
      <div className={`modal-overlay ${showCardModal ? 'active' : ''}`}>
        <div className="modal-content" style={{ maxWidth: 430 }}>
          <div className="modal-header">
            <h3 className="modal-title">🪪 My Membership Card</h3>
            <button className="modal-close" onClick={() => setShowCardModal(false)}>&times;</button>
          </div>
          <div className="modal-body" style={{ display: 'flex', justifyContent: 'center', padding: 30 }}>
            {user && (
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
                        <linearGradient id="gold-grad-card-member" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#fff9d6" />
                          <stop offset="50%" stopColor="#ffd700" />
                          <stop offset="100%" stopColor="#c79c1e" />
                        </linearGradient>
                      </defs>
                      <path 
                        d="M4 9L7.5 12.5L12 7L16.5 12.5L20 9L18.5 16.5L5.5 16.5L4 9Z" 
                        fill="url(#gold-grad-card-member)" 
                      />
                      <path 
                        d="M3 20.5C7.5 19 12 19 12 19C12 19 16.5 19 21 20.5V17C16.5 15.5 12 15.5 12 15.5C12 15.5 7.5 15.5 3 17V20.5Z" 
                        fill="url(#gold-grad-card-member)" 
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
                  <span className="card-type-label">CARDHOLDER</span>
                </div>
                
                <div className="card-body">
                  {user.avatar ? (
                    <img src={user.avatar} className="card-photo" alt="Avatar" />
                  ) : (
                    <div className="card-photo-placeholder">👤</div>
                  )}
                  <div className="card-user-details">
                    <span className="card-user-name">{user.name}</span>
                    <span className="card-user-id">ID: {user.id.substring(0, 12)}</span>
                    <span className="card-user-join">Member Since: {new Date(user.joinDate || Date.now()).toLocaleDateString()}</span>
                  </div>
                </div>
                
                <div className="card-footer">
                  <span className="card-footer-auth">ISSUED BY APEX LIBRARY</span>
                  <img src={getQRCodeUrl(user.id)} className="card-qr-code" alt="QR Code" />
                </div>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setShowCardModal(false)}>Close</button>
            <button type="button" className="btn className=btn-primary" onClick={() => window.print()}>🖨️ Print Card</button>
          </div>
        </div>
      </div>

      {/* MODAL: BOOK RATINGS & REVIEWS */}
      {selectedBookForReviews && (
        <div className="modal-overlay active">
          <div className="modal-content" style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3 className="modal-title">💬 Reviews: {selectedBookForReviews.title}</h3>
              <button className="modal-close" onClick={() => setSelectedBookForReviews(null)}>&times;</button>
            </div>
            <div className="modal-body" style={{ maxHeight: '400px', overflowY: 'auto', paddingRight: '8px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
                {bookReviews.length === 0 ? (
                  <p className="text-muted" style={{ fontSize: 13, textAlign: 'center', padding: '20px 0' }}>No reviews yet. Be the first to share your thoughts!</p>
                ) : (
                  bookReviews.map((rev, idx) => (
                    <div key={idx} style={{ background: 'var(--bg-main)', border: '1px solid var(--border-color)', padding: 12, borderRadius: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <strong style={{ fontSize: 13, color: 'var(--text-main)' }}>{rev.name}</strong>
                        <span style={{ color: '#ffd700', fontSize: 12 }}>{'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}</span>
                      </div>
                      <p style={{ fontSize: 12, color: 'var(--text-main)', margin: '4px 0 0 0' }}>{rev.comment}</p>
                      <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block', marginTop: 4 }}>{new Date(rev.date).toLocaleDateString()}</span>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddReview} style={{ borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
                <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>Leave a Review</h4>
                <div className="form-group" style={{ marginBottom: 12 }}>
                  <label className="form-label" style={{ fontSize: 11 }}>Rating</label>
                  <select className="form-control" value={userReviewRating} onChange={(e) => setUserReviewRating(parseInt(e.target.value))}>
                    <option value="5">⭐⭐⭐⭐⭐ (5/5)</option>
                    <option value="4">⭐⭐⭐⭐ (4/5)</option>
                    <option value="3">⭐⭐⭐ (3/5)</option>
                    <option value="2">⭐⭐ (2/5)</option>
                    <option value="1">⭐ (1/5)</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 12 }}>
                  <label className="form-label" style={{ fontSize: 11 }}>Comment</label>
                  <textarea 
                    className="form-control" 
                    rows="3" 
                    value={userReviewComment} 
                    onChange={(e) => setUserReviewComment(e.target.value)} 
                    placeholder="Write your review here..."
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" style={{ fontWeight: 600 }}>Submit Review</button>
              </form>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedBookForReviews(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EBOOK CHAPTER PREVIEW */}
      {selectedBookForPreview && (
        <div className="modal-overlay active">
          <div className="modal-content" style={{ maxWidth: 600, background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(10px)' }}>
            <div className="modal-header">
              <h3 className="modal-title">📖 Digital Reader: {selectedBookForPreview.title}</h3>
              <button className="modal-close" onClick={() => setSelectedBookForPreview(null)}>&times;</button>
            </div>
            <div className="modal-body" style={{ padding: '24px 30px' }}>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 20, minHeight: 300, background: '#fdfbf7', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)', color: '#2d3748', fontFamily: 'Georgia, serif', lineHeight: 1.6, fontSize: 15 }}>
                <h4 style={{ textAlign: 'center', fontSize: 16, fontWeight: 700, marginBottom: 8, color: '#1a202c', fontFamily: 'system-ui, sans-serif' }}>
                  {getEbookChapters(selectedBookForPreview.title)[currentEbookPage - 1].chapter}
                </h4>
                <div style={{ whiteSpace: 'pre-wrap' }}>
                  {getEbookChapters(selectedBookForPreview.title)[currentEbookPage - 1].text}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20 }}>
                <button 
                  type="button" 
                  className="btn btn-secondary btn-sm"
                  disabled={currentEbookPage === 1}
                  onClick={() => setCurrentEbookPage(prev => Math.max(1, prev - 1))}
                >
                  &lt; Previous Chapter
                </button>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>Page {currentEbookPage} of 3</span>
                <button 
                  type="button" 
                  className="btn btn-secondary btn-sm"
                  disabled={currentEbookPage === 3}
                  onClick={() => setCurrentEbookPage(prev => Math.min(3, prev + 1))}
                >
                  Next Chapter &gt;
                </button>
              </div>
            </div>
            <div className="modal-footer">
              <span style={{ marginRight: 'auto', fontSize: 11, color: 'var(--text-muted)' }}>Powered by Apex Digital E-Reader</span>
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedBookForPreview(null)}>Close Reader</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: FINE ONLINE PAYMENT GATEWAY */}
      {activePayFineLoan && (
        <div className="modal-overlay active">
          <div className="modal-content" style={{ maxWidth: 400 }}>
            <div className="modal-header">
              <h3 className="modal-title">💳 Secure Fine Payment Gateway</h3>
              <button className="modal-close" onClick={() => setActivePayFineLoan(null)}>&times;</button>
            </div>
            <form onSubmit={handlePayFineSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-color)', padding: 16, borderRadius: 12, textAlign: 'center' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Outstanding Fee Amount</span>
                  <h2 style={{ margin: '4px 0', color: 'var(--danger)', fontWeight: 700 }}>${activePayFineLoan.fineAmount.toFixed(2)}</h2>
                  <span style={{ fontSize: 11, color: 'var(--text-main)' }}>Book: <strong>{activePayFineLoan.bookId?.title}</strong></span>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: 11 }}>Cardholder Name</label>
                  <input type="text" className="form-control" defaultValue={user.name} required />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: 11 }}>16-Digit Card Number</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="4000 1234 5678 9010" 
                    maxLength="19"
                    value={cardNumber} 
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 16);
                      const formatted = val.replace(/(\d{4})(?=\d)/g, '$1 ');
                      setCardNumber(formatted);
                    }}
                    required 
                  />
                </div>

                <div className="form-row-2col" style={{ marginBottom: 0 }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: 11 }}>Expiration Date</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="MM/YY" 
                      maxLength="5"
                      value={cardExpiry} 
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                        let formatted = val;
                        if (val.length > 2) {
                          formatted = `${val.slice(0, 2)}/${val.slice(2)}`;
                        }
                        setCardExpiry(formatted);
                      }}
                      required 
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: 11 }}>Security CVV</label>
                    <input 
                      type="password" 
                      className="form-control" 
                      placeholder="123" 
                      maxLength="3"
                      value={cardCvv} 
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                      required 
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: 'var(--text-muted)' }}>
                  <span>🔒</span>
                  <span>SSL 256-Bit Encrypted Simulated Payment Transaction</span>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setActivePayFineLoan(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ fontWeight: 600 }} disabled={isPayingFine}>
                  {isPayingFine ? 'Processing Security Pay...' : `Pay $${activePayFineLoan.fineAmount.toFixed(2)} Now`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
