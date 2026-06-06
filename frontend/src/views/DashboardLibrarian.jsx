import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { getReservations, updateReservationStatus, addLoan, getLoans, getReturnRequests, updateReturnStatus, addFine, calculateLateFee } from '../utils/libraryStorage';

export const DashboardLibrarian = () => {
  const { user, getAuthHeaders, API_BASE_URL, simulatedDate, showToast } = useAuth();
  const isFirstRender = useRef(true);
  
  // Inventory state
  const [books, setBooks] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [booksLoading, setBooksLoading] = useState(false);

  // Core Data States
  const [loans, setLoans] = useState([]);
  const [members, setMembers] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [spaceBookings, setSpaceBookings] = useState([]);

  // Active Directories
  const [selectedBookForReviews, setSelectedBookForReviews] = useState(null);
  const [bookReviews, setBookReviews] = useState([]);
  const [userReviewRating, setUserReviewRating] = useState(5);
  const [userReviewComment, setUserReviewComment] = useState('');
  // New state for pending book reservations and return requests
  const [pendingReservations, setPendingReservations] = useState([]);
  const [pendingReturnRequests, setPendingReturnRequests] = useState([]);

  // Modal display toggles
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [showEditBookModal, setShowEditBookModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);

  // Book Add/Edit Form States
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookCategory, setBookCategory] = useState('');
  const [bookIsbn, setBookIsbn] = useState('');
  const [bookQty, setBookQty] = useState(1);
  const [bookRack, setBookRack] = useState('A-1');
  const [bookCoverUrl, setBookCoverUrl] = useState('');
  const [bookDesc, setBookDesc] = useState('');
  const [editBookId, setEditBookId] = useState('');
  const [isbnLoading, setIsbnLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  // Cover Image System States
  const [imageOption, setImageOption] = useState('url'); // 'url' or 'upload'
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [imageError, setImageError] = useState(false);

  // Helper to prefix local uploads
  const getBookCoverUrl = (coverImage) => {
    if (!coverImage) return '';
    if (coverImage.startsWith('http://') || coverImage.startsWith('https://') || coverImage.startsWith('data:')) {
      return coverImage;
    }
    return `http://localhost:5000${coverImage}`;
  };

  useEffect(() => {
    setImageError(false);
  }, [imagePreview]);

  const handleImageOptionChange = (option) => {
    setImageOption(option);
    if (option === 'url') {
      setSelectedFile(null);
      setImagePreview(bookCoverUrl);
    } else {
      setBookCoverUrl('');
      if (selectedFile) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setImagePreview(reader.result);
        };
        reader.readAsDataURL(selectedFile);
      } else {
        setImagePreview('');
      }
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast('File size must be less than 2MB', 'error');
      e.target.value = null;
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      showToast('Only JPG, PNG, and WEBP formats are accepted', 'error');
      e.target.value = null;
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  };

  // Book Issuing Form States
  const [issueBookId, setIssueBookId] = useState('');
  const [issueBookTitle, setIssueBookTitle] = useState('');
  const [issueBookIsbn, setIssueBookIsbn] = useState('');
  const [issueMemberId, setIssueMemberId] = useState('');
  const [issueDueDate, setIssueDueDate] = useState('');
  const [issueLoading, setIssueLoading] = useState(false);

  // Return Processing States
  const [returnLoanId, setReturnLoanId] = useState('');
  const [returnBookTitle, setReturnBookTitle] = useState('');
  const [returnMemberName, setReturnMemberName] = useState('');
  const [returnLoading, setReturnLoading] = useState(false);

  // Load datasets on startup
  useEffect(() => {
    fetchBooks();
    fetchMembers();
    fetchLoans();
    fetchReservations();
    fetchSpaceBookings();
    // Load pending reservations and return requests for approval
    setPendingReservations(getReservations().filter(r => r.status === 'Pending'));
    setPendingReturnRequests(getReturnRequests().filter(r => r.status === 'Pending'));
  }, [currentPage, categoryFilter, statusFilter]);

  // Trigger search on input change
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const delayDebounceFn = setTimeout(() => {
      setCurrentPage(1);
      fetchBooks();
    }, 400);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const fetchBooks = async () => {
    setBooksLoading(true);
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
      showToast('Error loading books list', 'error');
    } finally {
      setBooksLoading(false);
    }
  };

  const fetchMembers = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/members`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) {
        // Only active members (no admins/librarians to issue books to)
        setMembers(data.members.filter(m => m.role === 'member' && m.status === 'active'));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchLoans = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/loans`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) {
        setLoans(data.loans);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchReservations = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/reservations`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) {
        setReservations(data.reservations);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSpaceBookings = () => {
    try {
      const saved = localStorage.getItem('all_room_bookings');
      setSpaceBookings(saved ? JSON.parse(saved) : []);
    } catch (e) {
      setSpaceBookings([]);
    }
  };

  const handleApproveSpaceBooking = (bookingId) => {
    try {
      const saved = localStorage.getItem('all_room_bookings');
      const all = saved ? JSON.parse(saved) : [];
      const updated = all.map(b => b.id === bookingId ? { ...b, status: 'Confirmed' } : b);
      localStorage.setItem('all_room_bookings', JSON.stringify(updated));
      setSpaceBookings(updated);
      showToast('Study space reservation approved successfully!', 'success');
    } catch (e) {
      showToast('Error approving study space', 'error');
    }
  };

  const handleRejectSpaceBooking = (bookingId) => {
    try {
      const saved = localStorage.getItem('all_room_bookings');
      const all = saved ? JSON.parse(saved) : [];
      const updated = all.map(b => b.id === bookingId ? { ...b, status: 'Rejected' } : b);
      localStorage.setItem('all_room_bookings', JSON.stringify(updated));
      setSpaceBookings(updated);
      showToast('Study space reservation request rejected.', 'info');
    } catch (e) {
      showToast('Error rejecting study space', 'error');
    }
  };

  const handleDeleteSpaceBooking = (bookingId) => {
    if (!window.confirm('Permanently delete this space reservation record?')) return;
    try {
      const saved = localStorage.getItem('all_room_bookings');
      const all = saved ? JSON.parse(saved) : [];
      const updated = all.filter(b => b.id !== bookingId);
      localStorage.setItem('all_room_bookings', JSON.stringify(updated));
      setSpaceBookings(updated);
      showToast('Space reservation record deleted.', 'info');
    } catch (e) {
      showToast('Error deleting space reservation', 'error');
    }
  };

  // Google Books Metadata Resolver using ISBN
  const handleIsbnBlur = async () => {
    if (!bookIsbn || bookIsbn.length < 10) return;
    
    setIsbnLoading(true);
    try {
      showToast('Querying Google Books database for metadata...', 'info');
      const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${bookIsbn}`);
      const data = await res.json();
      
      if (data.items && data.items.length > 0) {
        const info = data.items[0].volumeInfo;
        setBookTitle(info.title || '');
        setBookAuthor(info.authors ? info.authors.join(', ') : '');
        setBookDesc(info.description ? info.description.substring(0, 300) + '...' : '');
        
        // Resolve cover image
        if (info.imageLinks && info.imageLinks.thumbnail) {
          const thumb = info.imageLinks.thumbnail.replace('http://', 'https://');
          setBookCoverUrl(thumb);
          setImageOption('url');
          setImagePreview(thumb);
        } else {
          setBookCoverUrl('');
          setImagePreview('');
        }
        
        // Auto resolve category/genre mapping
        if (info.categories && info.categories.length > 0) {
          const mainCategory = info.categories[0];
          if (mainCategory.toLowerCase().includes('computer') || mainCategory.toLowerCase().includes('tech')) {
            setBookCategory('Technology');
          } else if (mainCategory.toLowerCase().includes('science')) {
            setBookCategory('Science');
          } else if (mainCategory.toLowerCase().includes('fantasy') || mainCategory.toLowerCase().includes('fiction')) {
            setBookCategory('Fantasy');
          } else if (mainCategory.toLowerCase().includes('biography')) {
            setBookCategory('Biography');
          } else {
            setBookCategory('Fiction');
          }
        }

        showToast('Metadata auto-filled successfully!', 'success');
      } else {
        showToast('No record found for this ISBN. Please enter details manually.', 'info');
      }
    } catch (err) {
      console.error(err);
      showToast('Error querying Google Books database', 'error');
    } finally {
      setIsbnLoading(false);
    }
  };

  // Add Book record
  const handleAddBookSubmit = async (e) => {
    e.preventDefault();
    if (!bookTitle || !bookAuthor || !bookCategory || !bookIsbn || bookQty === undefined) {
      return showToast('Please fill all required fields', 'error');
    }

    setSaveLoading(true);
    try {
      // 1. If upload option is active and file is selected, upload first
      let finalCover = bookCoverUrl;
      if (imageOption === 'upload' && selectedFile) {
        const formData = new FormData();
        formData.append('coverImage', selectedFile);

        const uploadHeaders = { ...getAuthHeaders() };
        delete uploadHeaders['Content-Type']; // Browser sets this automatically with boundary

        const uploadRes = await fetch(`${API_BASE_URL}/books/upload`, {
          method: 'POST',
          headers: uploadHeaders,
          body: formData
        });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          throw new Error(uploadData.message || 'Image upload failed');
        }
        finalCover = uploadData.filePath;
      }

      // 2. Submit the book record
      const res = await fetch(`${API_BASE_URL}/books`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title: bookTitle,
          author: bookAuthor,
          category: bookCategory,
          isbn: bookIsbn,
          quantity: bookQty,
          rackNumber: bookRack,
          coverImage: finalCover,
          coverUrl: finalCover,
          description: bookDesc
        })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.message || 'Error saving book');

      showToast(`Book "${bookTitle}" successfully saved to catalog!`, 'success');
      setShowAddBookModal(false);
      clearBookForm();
      fetchBooks();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaveLoading(false);
    }
  };

  // Edit Book modal filler
  const handleOpenEditModal = (book) => {
    setEditBookId(book._id);
    setBookTitle(book.title);
    setBookAuthor(book.author);
    setBookCategory(book.category);
    setBookIsbn(book.isbn);
    setBookQty(book.quantity);
    setBookRack(book.rackNumber);
    const cover = book.coverImage || book.coverUrl || '';
    setBookCoverUrl(cover);
    setBookDesc(book.description || '');

    if (cover && cover.startsWith('/uploads/')) {
      setImageOption('upload');
      setSelectedFile(null);
      setImagePreview(getBookCoverUrl(cover));
    } else {
      setImageOption('url');
      setSelectedFile(null);
      setImagePreview(cover);
    }

    setShowEditBookModal(true);
  };

  // Edit Book update
  const handleEditBookSubmit = async (e) => {
    e.preventDefault();
    setSaveLoading(true);
    try {
      // 1. If upload option is active and a file is selected, upload it
      let finalCover = bookCoverUrl;
      if (imageOption === 'upload' && selectedFile) {
        const formData = new FormData();
        formData.append('coverImage', selectedFile);

        const uploadHeaders = { ...getAuthHeaders() };
        delete uploadHeaders['Content-Type']; // Let browser set boundary

        const uploadRes = await fetch(`${API_BASE_URL}/books/upload`, {
          method: 'POST',
          headers: uploadHeaders,
          body: formData
        });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          throw new Error(uploadData.message || 'Image upload failed');
        }
        finalCover = uploadData.filePath;
      }

      // 2. Submit the book record updates
      const res = await fetch(`${API_BASE_URL}/books/${editBookId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title: bookTitle,
          author: bookAuthor,
          category: bookCategory,
          isbn: bookIsbn,
          quantity: bookQty,
          rackNumber: bookRack,
          coverImage: finalCover,
          coverUrl: finalCover,
          description: bookDesc
        })
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Update failed');

      showToast(`Book record for "${bookTitle}" updated successfully!`, 'success');
      setShowEditBookModal(false);
      clearBookForm();
      fetchBooks();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaveLoading(false);
    }
  };

  // Delete book record
  const handleDeleteBook = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;

    try {
      const res = await fetch(`${API_BASE_URL}/books/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Delete failed');

      showToast('Book deleted from catalog successfully', 'success');
      fetchBooks();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Open Issue Book Form Modal
  const handleOpenIssueModal = (book) => {
    setIssueBookId(book._id);
    setIssueBookTitle(book.title);
    setIssueBookIsbn(book.isbn);
    setIssueMemberId('');
    // Auto calculate 14 days loan period default from simulatedDate
    const defDueDate = new Date(simulatedDate);
    defDueDate.setDate(defDueDate.getDate() + 14);
    setIssueDueDate(defDueDate.toISOString().split('T')[0]);
    setShowIssueModal(true);
  };

  // Open Issue Book Form Modal from a reservation request
  const handleApproveReservationIssue = (resv) => {
    if (!resv.bookId || !resv.userId) {
      showToast('Invalid reservation details', 'error');
      return;
    }
    setIssueBookId(resv.bookId._id);
    setIssueBookTitle(resv.bookId.title);
    setIssueBookIsbn(resv.bookId.isbn);
    setIssueMemberId(resv.userId._id || resv.userId);
    // Auto calculate 14 days loan period default from simulatedDate
    const defDueDate = new Date(simulatedDate);
    defDueDate.setDate(defDueDate.getDate() + 14);
    setIssueDueDate(defDueDate.toISOString().split('T')[0]);
    setShowIssueModal(true);
  };

  // Issue Book Submit
  const handleIssueBookSubmit = async (e) => {
    e.preventDefault();
    if (!issueMemberId || !issueDueDate) {
      return showToast('Please select a member and choose due date', 'error');
    }

    setIssueLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/loans/issue`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          bookId: issueBookId,
          memberId: issueMemberId,
          dueDate: issueDueDate,
          simulatedDate // pass current simulator date
        })
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Failed to issue book');

      showToast('Book issued successfully!', 'success');
      setShowIssueModal(false);
      setIssueMemberId('');
      fetchBooks();
      fetchLoans();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIssueLoading(false);
    }
  };

  // Open Return Confirmation Modal
  const handleOpenReturnModal = (loan) => {
    setReturnLoanId(loan._id);
    setReturnBookTitle(loan.bookId.title);
    setReturnMemberName(loan.userId.name);
    setShowReturnModal(true);
  };

  // Process Return Submit
  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    setReturnLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/loans/return`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          loanId: returnLoanId,
          simulatedDate // pass simulatedDate to compute overdue fee
        })
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Return failed');

      if (data.fineAmount > 0) {
        showToast(`Book returned! Late fine calculated: $${data.fineAmount.toFixed(2)}`, 'warning');
      } else {
        showToast('Book returned successfully with zero fines!', 'success');
      }

      setShowReturnModal(false);
      fetchBooks();
      fetchLoans();
      fetchReservations();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setReturnLoading(false);
    }
  };

  // Process manual fine payment
  const handlePayFine = async (loanId, amount) => {
    try {
      const res = await fetch(`${API_BASE_URL}/loans/pay-fine`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ loanId, paymentAmount: amount })
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Payment failed');

      showToast('Fine marked as paid successfully!', 'success');
      fetchLoans();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Cancel hold reservation
  const handleCancelHold = async (reservationId) => {
    if (!window.confirm('Cancel this hold request?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/reservations/cancel/${reservationId}`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Cancellation failed');

      showToast('Hold reservation cancelled successfully', 'success');
      fetchReservations();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Delete hold reservation record
  const handleDeleteReservation = async (reservationId) => {
    if (!window.confirm(`Are you sure you want to permanently delete hold reservation ${reservationId}?`)) return;
    try {
      const res = await fetch(`${API_BASE_URL}/reservations/${reservationId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Delete failed');

      showToast('Hold reservation deleted successfully', 'success');
      fetchReservations();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Delete loan transaction
  const handleDeleteLoan = async (loanId) => {
    if (!window.confirm(`Are you sure you want to permanently delete loan transaction ${loanId}? This will remove it from the system ledger.`)) return;
    try {
      const res = await fetch(`${API_BASE_URL}/loans/${loanId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Delete failed');

      showToast('Loan transaction deleted successfully', 'success');
      fetchLoans();
      fetchBooks();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Approve reservation (set status to 'active')
  const handleApproveReservation = async (reservationId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/reservations/${reservationId}/status`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: 'active' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Approval failed');

      showToast('Reservation approved. You can now issue the book.', 'success');
      fetchReservations();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Reject reservation (set status to 'rejected')
  const handleRejectReservation = async (reservationId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/reservations/${reservationId}/status`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: 'rejected' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Rejection failed');

      showToast('Reservation rejected. Member will be notified.', 'info');
      fetchReservations();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Approve return request (set status to 'Approved' and process backend return)
  const handleApproveReturn = async (returnId) => {
    const requests = getReturnRequests();
    const req = requests.find(r => r._id === returnId || r.id === returnId);
    if (!req) {
      showToast('Return request details not found', 'error');
      return;
    }

    try {
      // 1. Call backend API to process the actual return
      const res = await fetch(`${API_BASE_URL}/loans/return`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          loanId: req.loanId,
          simulatedDate
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Return approval failed');

      // 2. Update status of the return request in local storage
      const updated = updateReturnStatus(returnId, 'Approved');
      setPendingReturnRequests(updated.filter(r => r.status === 'Pending'));

      if (data.fineAmount > 0) {
        showToast(`Return request approved! Late fine calculated: $${data.fineAmount.toFixed(2)}`, 'warning');
      } else {
        showToast('Return request approved successfully!', 'success');
      }

      fetchBooks();
      fetchLoans();
      fetchReservations();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Reject return request (set status to 'Rejected')
  const handleRejectReturn = (returnId) => {
    const updated = updateReturnStatus(returnId, 'Rejected');
    setPendingReturnRequests(updated.filter(r => r.status === 'Pending'));
    showToast('Return request rejected.', 'info');
  };

  // Print Loans Report (hiding Catalog section)
  const handlePrintLoansReport = () => {
    document.body.classList.add('printing-loans-report');
    window.print();
    document.body.classList.remove('printing-loans-report');
  };

  const clearBookForm = () => {
    setEditBookId('');
    setBookTitle('');
    setBookAuthor('');
    setBookCategory('');
    setBookIsbn('');
    setBookQty(1);
    setBookRack('A-1');
    setBookCoverUrl('');
    setBookDesc('');
    setImageOption('url');
    setSelectedFile(null);
    setImagePreview('');
    setImageError(false);
    
    // Clear DOM file input values
    const addFile = document.getElementById('add-book-cover-file');
    if (addFile) addFile.value = '';
    const editFile = document.getElementById('edit-book-cover-file');
    if (editFile) editFile.value = '';
  };

  return (
    <div className="tab-panel">
      
      {/* SECTION 1: INVENTORY MANAGEMENT */}
      <div id="librarian-catalog-section" className="panel-card w-100" style={{ marginBottom: 32 }}>
        <div className="panel-header" style={{ flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h3 className="panel-title">Catalog Inventory</h3>
            <p className="page-subtitle" style={{ fontSize: 12 }}>
              {user && user.role === 'admin'
                ? 'Create, modify, and delete books in the database catalog'
                : 'Browse books in the database catalog and manage member lendings'}
            </p>
          </div>
          {user && user.role === 'admin' && (
            <button className="btn btn-primary btn-sm" onClick={() => { clearBookForm(); setShowAddBookModal(true); }}>
              ＋ Add New Book
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="catalog-filter-bar" style={{ padding: '12px 16px', marginBottom: 24 }}>
          <div className="filter-group">
            <input 
              type="text" 
              className="form-control-inline" 
              style={{ width: 230 }} 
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
              <option value="All">All Stock Levels</option>
              <option value="Available">In Stock Only</option>
              <option value="Out of Stock">Out of Stock Only</option>
            </select>
          </div>
        </div>

        {/* Books List Grid */}
        {booksLoading ? (
          <div style={{ minHeight: '580px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <p style={{ textAlign: 'center', margin: 0 }}>Loading books...</p>
          </div>
        ) : (
          <>
            <div className="catalog-grid">
              {books.length === 0 ? (
                <div style={{ gridColumn: 'span 3', textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                  No matching books found.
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
                      
                      <div className="book-card-actions" style={{ marginTop: 'auto', paddingTop: 12 }}>
                        <button 
                          className="btn btn-primary btn-sm"
                          onClick={() => handleOpenIssueModal(book)}
                          disabled={book.availableCopies <= 0}
                        >
                          🤝 Issue
                        </button>
                        {user && user.role === 'admin' && (
                          <>
                            <button 
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleOpenEditModal(book)}
                            >
                              ✏️ Edit
                            </button>
                            <button 
                              className="btn btn-danger btn-sm"
                              style={{ padding: '6px 8px' }}
                              onClick={() => handleDeleteBook(book._id, book.title)}
                            >
                              🗑
                            </button>
                          </>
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

      {/* SECTION 2: ACTIVE LOANS LEDGER */}
      <div className="panel-card w-100" style={{ marginBottom: 32 }}>
        <div className="panel-header">
          <h3 className="panel-title">Active Loan Ledger</h3>
          <button className="btn btn-premium-info btn-sm" onClick={handlePrintLoansReport}>🖨️ Print Loans Report</button>
        </div>
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Book Title</th>
                <th>Member</th>
                <th>Issue Date</th>
                <th>Due Date</th>
                <th>Return Date</th>
                <th>Fines / Status</th>
                <th className="no-print">Action</th>
              </tr>
            </thead>
            <tbody>
              {loans.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                    No active loans found.
                  </td>
                </tr>
              ) : (
                loans.map((loan) => (
                  <tr key={loan._id}>
                    <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{loan._id}</td>
                    <td style={{ fontWeight: 600 }}>{loan.bookId ? loan.bookId.title : 'Deleted Book'}</td>
                    <td>{loan.userId ? loan.userId.name : 'Deleted Member'}</td>
                    <td>{new Date(loan.issueDate).toLocaleDateString()}</td>
                    <td>{new Date(loan.dueDate).toLocaleDateString()}</td>
                    <td>{loan.returnDate ? new Date(loan.returnDate).toLocaleDateString() : '—'}</td>
                    <td>
                      {loan.status === 'issued' && <span className="badge badge-primary">Issued</span>}
                      {loan.status === 'returned' && <span className="badge badge-success">Returned</span>}
                      {loan.status === 'overdue' && <span className="badge badge-danger">Overdue</span>}
                      
                      {loan.fineAmount > 0 && (
                        <div style={{ marginTop: 4 }}>
                          <span className={`badge ${loan.fineStatus === 'paid' ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: 10 }}>
                            {loan.fineStatus === 'paid' ? 'Paid' : 'Unpaid'}: ${loan.fineAmount.toFixed(2)}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="no-print" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      {loan.status !== 'returned' ? (
                        <button 
                          className="btn btn-primary btn-sm"
                          style={{ padding: '4px 8px' }}
                          onClick={() => handleOpenReturnModal(loan)}
                        >
                          🔄 Return
                        </button>
                      ) : loan.fineStatus === 'unpaid' ? (
                        <button 
                          className="btn btn-outline-danger btn-sm"
                          style={{ padding: '4px 8px' }}
                          onClick={() => handlePayFine(loan._id, loan.fineAmount)}
                        >
                          💰 Clear Fine
                        </button>
                      ) : (
                        <span className="text-muted" style={{ fontSize: 12 }}>Completed</span>
                      )}
                      <button 
                        className="btn btn-danger btn-sm"
                        style={{ padding: '4px 8px', marginLeft: 'auto' }}
                        title="Delete Transaction"
                        onClick={() => handleDeleteLoan(loan._id)}
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 3: RESERVATIONS HOLD QUEUE */}
      <div className="panel-card w-100">
        <div className="panel-header">
          <h3 className="panel-title">Hold Reservations Queue</h3>
        </div>
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Hold ID</th>
                <th>Book Title</th>
                <th>Member Name</th>
                <th>Hold Date</th>
                <th>Status</th>
                <th className="no-print">Actions</th>
              </tr>
            </thead>
            <tbody>
              {reservations.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                    No hold reservations in queue.
                  </td>
                </tr>
              ) : (
                reservations.map((resv) => (
                  <tr key={resv._id}>
                    <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{resv._id}</td>
                    <td style={{ fontWeight: 600 }}>{resv.bookId ? resv.bookId.title : 'Deleted Book'}</td>
                    <td>{resv.userId ? resv.userId.name : 'Deleted Member'}</td>
                    <td>{new Date(resv.reservationDate).toLocaleDateString()}</td>
                    <td>
                      <span className={`badge ${resv.status === 'pending' ? 'badge-secondary' : resv.status === 'active' ? 'badge-success' : 'badge-danger'}`} style={{ textTransform: 'capitalize' }}>
                        {resv.status}
                      </span>
                    </td>
                    <td className="no-print" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      {resv.status === 'pending' && (
                        <>
                          <button
                            className="btn btn-primary btn-sm"
                            style={{ padding: '4px 8px' }}
                            onClick={() => handleApproveReservation(resv._id)}
                          >
                            ✅ Approve
                          </button>
                          <button
                            className="btn btn-outline-danger btn-sm"
                            style={{ padding: '4px 8px' }}
                            onClick={() => handleRejectReservation(resv._id)}
                          >
                            ✖️ Reject
                          </button>
                        </>
                      )}
                      {resv.status === 'active' && (
                        <button
                          className="btn btn-primary btn-sm"
                          style={{ padding: '4px 8px' }}
                          onClick={() => handleApproveReservationIssue(resv)}
                        >
                          🤝 Issue Book
                        </button>
                      )}
                      <button 
                        className="btn btn-danger btn-sm"
                        style={{ padding: '4px 8px', marginLeft: 'auto' }}
                        title="Delete Hold Reservation"
                        onClick={() => handleDeleteReservation(resv._id)}
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel-card w-100" style={{ marginTop: 32 }}>
        <div className="panel-header">
          <h3 className="panel-title">Return Requests Queue</h3>
        </div>
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Book Title</th>
                <th>Member Name</th>
                <th>Request Date</th>
                <th>Status</th>
                <th className="no-print">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingReturnRequests.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                    No pending return requests.
                  </td>
                </tr>
              ) : (
                pendingReturnRequests.map((req) => (
                  <tr key={req._id}>
                    <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{req._id}</td>
                    <td style={{ fontWeight: 600 }}>{req.bookId ? req.bookId.title : 'Deleted Book'}</td>
                    <td>{req.userId ? req.userId.name : 'Deleted Member'}</td>
                    <td>{new Date(req.requestDate).toLocaleDateString()}</td>
                    <td>
                      <span className={`badge ${req.status === 'Pending' ? 'badge-secondary' : req.status === 'Approved' ? 'badge-success' : 'badge-danger'}`} style={{ textTransform: 'capitalize' }}>
                        {req.status}
                      </span>
                    </td>
                    <td className="no-print" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      {req.status === 'Pending' && (
                        <>
                          <button className="btn btn-success btn-sm" style={{ padding: '4px 8px' }} onClick={() => handleApproveReturn(req._id)}>
                            ✅ Approve
                          </button>
                          <button className="btn btn-outline-danger btn-sm" style={{ padding: '4px 8px' }} onClick={() => handleRejectReturn(req._id)}>
                            ✖️ Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 4: STUDY SPACE RESERVATION REQUESTS */}
      <div className="panel-card w-100" style={{ marginTop: 32 }}>
        <div className="panel-header">
          <h3 className="panel-title">🏢 Study Space Reservation Requests</h3>
        </div>
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Resource</th>
                <th>Member Name</th>
                <th>Member Email</th>
                <th>Reservation Date</th>
                <th>Time Slot</th>
                <th>Status</th>
                <th className="no-print">Actions</th>
              </tr>
            </thead>
            <tbody>
              {spaceBookings.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                    No space reservations in queue.
                  </td>
                </tr>
              ) : (
                spaceBookings.map((sb) => (
                  <tr key={sb.id}>
                    <td style={{ fontWeight: 600 }}>{sb.room}</td>
                    <td>{sb.userName || 'Unknown Member'}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{sb.userEmail || '—'}</td>
                    <td>{sb.date}</td>
                    <td>{sb.timeSlot}</td>
                    <td>
                      <span className={`badge ${
                        sb.status === 'Confirmed' 
                          ? 'badge-success' 
                          : sb.status === 'Pending' 
                            ? 'badge-secondary' 
                            : 'badge-danger'
                      }`} style={{ textTransform: 'capitalize' }}>
                        {sb.status || 'Pending'}
                      </span>
                    </td>
                    <td className="no-print" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      {sb.status === 'Pending' && (
                        <>
                          <button 
                            className="btn btn-premium-success btn-sm" 
                            style={{ padding: '4px 8px' }}
                            onClick={() => handleApproveSpaceBooking(sb.id)}
                          >
                            ✓ Approve
                          </button>
                          <button 
                            className="btn btn-outline-danger btn-sm" 
                            style={{ padding: '4px 8px' }}
                            onClick={() => handleRejectSpaceBooking(sb.id)}
                          >
                            ❌ Reject
                          </button>
                        </>
                      )}
                      <button 
                        className="btn btn-danger btn-sm"
                        style={{ padding: '4px 8px', marginLeft: 'auto' }}
                        title="Delete Space Reservation"
                        onClick={() => handleDeleteSpaceBooking(sb.id)}
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: ADD BOOK */}
      <div className={`modal-overlay ${showAddBookModal ? 'active' : ''}`}>
        <div className="modal-content">
          <div className="modal-header">
            <h3 className="modal-title">＋ Catalog New Book Record</h3>
            <button className="modal-close" onClick={() => setShowAddBookModal(false)}>&times;</button>
          </div>
          <form onSubmit={handleAddBookSubmit}>
            <div className="modal-body">
              {/* Cover preview and instructions */}
              <div className="cover-lookup-container" style={{ display: 'flex', gap: 16, marginBottom: 20, alignItems: 'flex-start' }}>
                <div className="cover-preview-box">
                  {imagePreview && !imageError ? (
                    <img 
                      src={getBookCoverUrl(imagePreview)} 
                      className="cover-preview-img" 
                      alt="Preview" 
                      onError={() => setImageError(true)}
                    />
                  ) : (
                    <div className="book-cover-generic-fallback" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', width: '100%', backgroundColor: 'var(--bg-muted)', color: 'var(--text-muted)' }}>
                      <span style={{ fontSize: 24 }}>📖</span>
                      <span style={{ fontSize: 10, marginTop: 4 }}>Image not found</span>
                    </div>
                  )}
                </div>
                <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="image-option-toggle" style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${imageOption === 'url' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => handleImageOptionChange('url')}
                      style={{ flex: 1, padding: '6px 12px', fontSize: '11px', fontWeight: 'bold' }}
                    >
                      Paste Image URL
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${imageOption === 'upload' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => handleImageOptionChange('upload')}
                      style={{ flex: 1, padding: '6px 12px', fontSize: '11px', fontWeight: 'bold' }}
                    >
                      Upload Image File
                    </button>
                  </div>
                  
                  {imageOption === 'url' ? (
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label" style={{ fontSize: 11, marginBottom: 4 }}>Image URL</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="Paste direct book cover image URL"
                        value={bookCoverUrl}
                        onChange={(e) => {
                          const val = e.target.value.replace('http://', 'https://');
                          setBookCoverUrl(val);
                          setImagePreview(val);
                          setImageError(false);
                        }}
                      />
                    </div>
                  ) : (
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label" style={{ fontSize: 11, marginBottom: 4 }}>Upload File (JPG, PNG, WEBP. Max 2MB)</label>
                      <label htmlFor="add-book-cover-file" className="custom-file-upload-zone">
                        <span>{selectedFile ? `📄 ${selectedFile.name}` : '📁 Select Cover Image File'}</span>
                        <span>
                          {selectedFile ? `(${Math.round(selectedFile.size / 1024)} KB) - Click to change` : 'Drag & drop or click to choose file'}
                        </span>
                      </label>
                      <input 
                        type="file" 
                        id="add-book-cover-file" 
                        style={{ display: 'none' }}
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFileChange}
                      />
                    </div>
                  )}
                  <p className="text-muted" style={{ fontSize: 11, margin: 0, lineHeight: 1.3 }}>
                    Type the 10 or 13-digit ISBN and blur to search Google Books for automatic metadata, or customize cover images above.
                  </p>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="add-isbn">ISBN Number</label>
                <input 
                  type="text" 
                  id="add-isbn" 
                  className="form-control" 
                  placeholder="e.g. 9780132350884" 
                  value={bookIsbn}
                  onChange={(e) => setBookIsbn(e.target.value)}
                  onBlur={handleIsbnBlur}
                  disabled={isbnLoading}
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="add-title">Book Title</label>
                <input 
                  type="text" 
                  id="add-title" 
                  className="form-control" 
                  placeholder="Title of book" 
                  value={bookTitle}
                  onChange={(e) => setBookTitle(e.target.value)}
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="add-author">Author(s)</label>
                <input 
                  type="text" 
                  id="add-author" 
                  className="form-control" 
                  placeholder="Author name" 
                  value={bookAuthor}
                  onChange={(e) => setBookAuthor(e.target.value)}
                  required 
                />
              </div>

              <div className="form-row-2col">
                <div className="form-group">
                  <label className="form-label" htmlFor="add-genre">Category / Genre</label>
                  <select 
                    id="add-genre" 
                    className="form-control"
                    value={bookCategory}
                    onChange={(e) => setBookCategory(e.target.value)}
                    required
                  >
                    <option value="">-- Select Category --</option>
                    <option value="Technology">Technology</option>
                    <option value="Fantasy">Fantasy</option>
                    <option value="Fiction">Fiction</option>
                    <option value="Science">Science</option>
                    <option value="Biography">Biography</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="add-qty">Total Stock copies</label>
                  <input 
                    type="number" 
                    id="add-qty" 
                    className="form-control" 
                    min="1"
                    value={bookQty}
                    onChange={(e) => setBookQty(parseInt(e.target.value, 10))}
                    required 
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="add-rack">Library Rack Position</label>
                <input 
                  type="text" 
                  id="add-rack" 
                  className="form-control" 
                  placeholder="e.g. A-12"
                  value={bookRack}
                  onChange={(e) => setBookRack(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="add-desc">Synopsis / Description</label>
                <textarea 
                  id="add-desc" 
                  className="form-control" 
                  rows="3" 
                  placeholder="Summary of book themes..."
                  value={bookDesc}
                  onChange={(e) => setBookDesc(e.target.value)}
                ></textarea>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowAddBookModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saveLoading}>
                {saveLoading ? 'Saving...' : 'Save Book'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* MODAL: EDIT BOOK */}
      <div className={`modal-overlay ${showEditBookModal ? 'active' : ''}`}>
        <div className="modal-content">
          <div className="modal-header">
            <h3 className="modal-title">✏️ Edit Book Record</h3>
            <button className="modal-close" onClick={() => setShowEditBookModal(false)}>&times;</button>
          </div>
          <form onSubmit={handleEditBookSubmit}>
            <div className="modal-body">
              <div className="cover-lookup-container" style={{ display: 'flex', gap: 16, marginBottom: 20, alignItems: 'flex-start' }}>
                <div className="cover-preview-box">
                  {imagePreview && !imageError ? (
                    <img 
                      src={getBookCoverUrl(imagePreview)} 
                      className="cover-preview-img" 
                      alt="Preview" 
                      onError={() => setImageError(true)}
                    />
                  ) : (
                    <div className="book-cover-generic-fallback" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', width: '100%', backgroundColor: 'var(--bg-muted)', color: 'var(--text-muted)' }}>
                      <span style={{ fontSize: 24 }}>📖</span>
                      <span style={{ fontSize: 10, marginTop: 4 }}>Image not found</span>
                    </div>
                  )}
                </div>
                <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="image-option-toggle" style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${imageOption === 'url' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => handleImageOptionChange('url')}
                      style={{ flex: 1, padding: '6px 12px', fontSize: '11px', fontWeight: 'bold' }}
                    >
                      Paste Image URL
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${imageOption === 'upload' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => handleImageOptionChange('upload')}
                      style={{ flex: 1, padding: '6px 12px', fontSize: '11px', fontWeight: 'bold' }}
                    >
                      Upload Image File
                    </button>
                  </div>
                  
                  {imageOption === 'url' ? (
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label" style={{ fontSize: 11, marginBottom: 4 }}>Image URL</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="Paste direct book cover image URL"
                        value={bookCoverUrl}
                        onChange={(e) => {
                          const val = e.target.value.replace('http://', 'https://');
                          setBookCoverUrl(val);
                          setImagePreview(val);
                          setImageError(false);
                        }}
                      />
                    </div>
                  ) : (
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label" style={{ fontSize: 11, marginBottom: 4 }}>Upload File (JPG, PNG, WEBP. Max 2MB)</label>
                      <label htmlFor="edit-book-cover-file" className="custom-file-upload-zone">
                        <span>{selectedFile ? `📄 ${selectedFile.name}` : '📁 Select Cover Image File'}</span>
                        <span>
                          {selectedFile ? `(${Math.round(selectedFile.size / 1024)} KB) - Click to change` : 'Drag & drop or click to choose file'}
                        </span>
                      </label>
                      <input 
                        type="file" 
                        id="edit-book-cover-file" 
                        style={{ display: 'none' }}
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFileChange}
                      />
                    </div>
                  )}
                  <p className="text-muted" style={{ fontSize: 11, margin: 0, lineHeight: 1.3 }}>
                    Customize cover image settings for this book record using the controls above.
                  </p>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="edit-title">Book Title</label>
                <input 
                  type="text" 
                  id="edit-title" 
                  className="form-control" 
                  value={bookTitle}
                  onChange={(e) => setBookTitle(e.target.value)}
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="edit-author">Author(s)</label>
                <input 
                  type="text" 
                  id="edit-author" 
                  className="form-control" 
                  value={bookAuthor}
                  onChange={(e) => setBookAuthor(e.target.value)}
                  required 
                />
              </div>

              <div className="form-row-2col">
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-genre">Category / Genre</label>
                  <select 
                    id="edit-genre" 
                    className="form-control"
                    value={bookCategory}
                    onChange={(e) => setBookCategory(e.target.value)}
                    required
                  >
                    <option value="Technology">Technology</option>
                    <option value="Fantasy">Fantasy</option>
                    <option value="Fiction">Fiction</option>
                    <option value="Science">Science</option>
                    <option value="Biography">Biography</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-qty">Total Stock Copies</label>
                  <input 
                    type="number" 
                    id="edit-qty" 
                    className="form-control" 
                    min="0"
                    value={bookQty}
                    onChange={(e) => setBookQty(parseInt(e.target.value, 10))}
                    required 
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="edit-rack">Library Rack Position</label>
                <input 
                  type="text" 
                  id="edit-rack" 
                  className="form-control" 
                  value={bookRack}
                  onChange={(e) => setBookRack(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="edit-desc">Synopsis / Description</label>
                <textarea 
                  id="edit-desc" 
                  className="form-control" 
                  rows="3" 
                  value={bookDesc}
                  onChange={(e) => setBookDesc(e.target.value)}
                ></textarea>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowEditBookModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saveLoading}>
                {saveLoading ? 'Updating...' : 'Update Book Details'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* MODAL: ISSUE BOOK LOAN */}
      <div className={`modal-overlay ${showIssueModal ? 'active' : ''}`}>
        <div className="modal-content">
          <div className="modal-header">
            <h3 className="modal-title">🤝 Issue Book Loan</h3>
            <button className="modal-close" onClick={() => setShowIssueModal(false)}>&times;</button>
          </div>
          <form onSubmit={handleIssueBookSubmit}>
            <div className="modal-body">
              <div style={{ backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', padding: 16, borderRadius: 'var(--border-radius-md)', marginBottom: 20 }}>
                <span className="text-muted" style={{ fontSize: 10, textTransform: 'uppercase', fontWeight: 700, letterSpacing: 0.5 }}>Book Selection</span>
                <h4 style={{ fontSize: 15, margin: '4px 0 2px 0' }}>{issueBookTitle}</h4>
                <span style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-muted)' }}>ISBN: {issueBookIsbn}</span>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="issue-member">Assign to Member</label>
                <select 
                  id="issue-member" 
                  className="form-control"
                  value={issueMemberId}
                  onChange={(e) => setIssueMemberId(e.target.value)}
                  required
                >
                  <option value="">-- Choose Member --</option>
                  {members.map((m) => (
                    <option key={m._id} value={m._id}>{m.name} ({m.email})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="issue-due">Due Return Date</label>
                <input 
                  type="date" 
                  id="issue-due" 
                  className="form-control" 
                  value={issueDueDate}
                  onChange={(e) => setIssueDueDate(e.target.value)}
                  required 
                />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowIssueModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={issueLoading}>
                {issueLoading ? 'Processing...' : 'Approve Loan'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* MODAL: PROCESS RETURN CONFIRMATION */}
      <div className={`modal-overlay ${showReturnModal ? 'active' : ''}`}>
        <div className="modal-content">
          <div className="modal-header">
            <h3 className="modal-title">🔄 Process Book Return</h3>
            <button className="modal-close" onClick={() => setShowReturnModal(false)}>&times;</button>
          </div>
          <form onSubmit={handleReturnSubmit}>
            <div className="modal-body" style={{ textAlign: 'center' }}>
              <p style={{ fontSize: 15, marginBottom: 16 }}>
                Are you sure you want to process the return of:
              </p>
              <div style={{ backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', padding: 16, borderRadius: 'var(--border-radius-md)', marginBottom: 20 }}>
                <h4 style={{ fontSize: 16, color: 'var(--primary)', marginBottom: 4 }}>{returnBookTitle}</h4>
                <span className="text-muted" style={{ fontSize: 13 }}>Borrowed by member: <strong>{returnMemberName}</strong></span>
              </div>
              <p className="text-muted" style={{ fontSize: 12 }}>
                Overdue fines (if any) will be calculated based on the simulated date: <strong>{simulatedDate}</strong>.
              </p>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowReturnModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={returnLoading}>
                {returnLoading ? 'Processing...' : 'Mark Book as Returned'}
              </button>
            </div>
          </form>
        </div>
      </div>

    </div>
  );
};
