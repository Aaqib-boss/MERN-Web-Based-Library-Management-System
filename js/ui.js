/* UI Interaction, Table Pagination, Theme Switching & Exporting Module */

const UI = {
    // Pagination state
    booksPage: 1,
    booksPerPage: 6,
    membersPage: 1,
    membersPerPage: 5,
    
    // Filtering state
    catalogSearch: '',
    catalogGenre: 'All',
    catalogAvailability: 'All',

    init() {
        this.setupTheme();
        this.setupEventListeners();
    },

    setupTheme() {
        const settings = DB.getSettings();
        const savedTheme = localStorage.getItem('lms_theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        
        // Setup initial UI states for theme toggle buttons
        const toggles = document.querySelectorAll('.theme-toggle');
        toggles.forEach(btn => {
            btn.innerHTML = savedTheme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
        });
    },

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('lms_theme', newTheme);
        
        const toggles = document.querySelectorAll('.theme-toggle');
        toggles.forEach(btn => {
            btn.innerHTML = newTheme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
        });
        
        Toasts.success(`Theme switched to ${newTheme} mode`);
    },

    // Modal Control Helpers
    openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    // Animate modal entrance
    if (window.anime) {
      anime({
        targets: modal,
        opacity: [0, 1],
        translateY: [-20, 0],
        duration: 300,
        easing: 'easeOutQuad'
      });
    }
  }
},

    closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    // Animate modal closing, then hide
    if (window.Animations && typeof Animations.animateModalOut === 'function') {
      Animations.animateModalOut(modal, () => {
        modal.classList.remove('active');
        document.body.style.overflow = '';
      });
    } else {
      // Fallback without animation
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  }
},

    switchTab(tabId) {
        // Session Guard: If no user is logged in, redirect to login page
        const currentUser = DB.getCurrentUser();
        if (!currentUser) {
            const mainContainer = document.querySelector('.app-container');
            const loginContainer = document.querySelector('.auth-container');
            if (loginContainer) loginContainer.classList.remove('hidden');
            if (mainContainer) mainContainer.classList.add('hidden');
            return;
        }

        // Deactivate all nav items & tab panels
        document.querySelectorAll('.sidebar-nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelectorAll('.tab-panel').forEach(panel => {
            panel.classList.remove('active');
        });

        // Activate matching elements
        const navItem = document.querySelector(`.sidebar-nav-item[data-tab="${tabId}"]`);
        if (navItem) navItem.classList.add('active');

        const panel = document.getElementById(`panel-${tabId}`);
        if (panel) {
            panel.classList.add('active');
            panel.classList.add('fade-in');
            setTimeout(() => panel.classList.remove('fade-in'), 300);
        }

        // Trigger updates if specific panels require refresh
        if (tabId === 'dashboard') {
            this.renderDashboard();
        } else if (tabId === 'catalog') {
            this.renderCatalog();
        } else if (tabId === 'members') {
            this.renderMembers();
        } else if (tabId === 'loans') {
            this.renderLoans();
        } else if (tabId === 'reservations') {
            this.renderReservations();
        } else if (tabId === 'announcements') {
            this.renderAnnouncements();
        } else if (tabId === 'profile') {
            if (window.Profile && typeof Profile.load === 'function') {
                Profile.load();
            }
        }
        // Apply page transition animation if Animations available
        if (typeof window !== 'undefined' && window.Animations && typeof Animations.animatePageIn === 'function') {
            const panel = document.getElementById(`panel-${tabId}`);
            if (panel) Animations.animatePageIn(panel);
        }
        
        // On mobile, collapse sidebar after navigating
        const sidebar = document.querySelector('.sidebar');
        if (sidebar && window.innerWidth <= 768) {
            sidebar.classList.remove('mobile-open');
        }
    },

    setupEventListeners() {
        // Global close click for modals on overlay
        document.querySelectorAll('.modal-overlay').forEach(overlay => {
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    this.closeModal(overlay.id);
                }
            });
        });
        // Announcement event listeners for UI refresh
        window.addEventListener('announcement-added', () => {
            this.renderAnnouncements();
        });
        window.addEventListener('announcement-updated', () => {
            this.renderAnnouncements();
        });
        // Global button click micro‑animation
        document.addEventListener('click', (e) => {
            if (e.target.matches('button')) {
                if (window.Animations && typeof Animations.animateButton === 'function') {
                    Animations.animateButton(e.target);
                }
            }
        });

        // Membership card print handler
        const printBtn = document.getElementById('btn-print-membership-card');
        if (printBtn) {
            printBtn.addEventListener('click', () => {
                if (window.MembershipCard && typeof window.MembershipCard.print === 'function') {
                    window.MembershipCard.print();
                } else {
                    Toasts.error('Membership card printing module is not available.');
                }
            });
        }
    },

    // Rendering Modules
    renderDashboard() {
        const books = DB.getBooks();
        const members = DB.getMembers();
        const loans = DB.getLoans();
        const activeLoans = loans.filter(l => l.status === 'issued');
        const overdueLoans = activeLoans.filter(l => l.fineAmount > 0);

        // Stats boxes
        document.getElementById('stat-total-books').textContent = books.reduce((sum, b) => sum + b.quantity, 0);
        document.getElementById('stat-total-members').textContent = members.filter(m => m.role === 'member').length;
        document.getElementById('stat-issued-books').textContent = activeLoans.length;
        document.getElementById('stat-overdue-books').textContent = overdueLoans.length;

        // Custom HSL Hues for dashboard elements
        const totalDistinctBooks = books.length;
        const availableBooks = books.reduce((sum, b) => sum + b.available, 0);
        
        // Circular progress indicator for book availability
        const availabilityPercent = totalDistinctBooks > 0 ? Math.round((availableBooks / books.reduce((sum, b) => sum + b.quantity, 0)) * 100) : 0;
        const circ = document.querySelector('.progress-ring-circle');
        if (circ) {
            const radius = circ.r ? circ.r.baseVal.value : (parseFloat(circ.getAttribute('r')) || 60);
            const circumference = radius * 2 * Math.PI;
            circ.style.strokeDasharray = `${circumference} ${circumference}`;
            const offset = circumference - (availabilityPercent / 100) * circumference;
            circ.style.strokeDashoffset = offset;
            document.querySelector('.progress-percent').textContent = `${availabilityPercent}%`;
        }

        // Render CSS-based Genre breakdown bars
        const genreCounts = {};
        books.forEach(b => {
            genreCounts[b.genre] = (genreCounts[b.genre] || 0) + b.quantity;
        });

        const chartContainer = document.getElementById('genre-breakdown-chart');
        if (chartContainer) {
            chartContainer.innerHTML = '';
            const maxGenreCount = Math.max(...Object.values(genreCounts), 1);
            
            Object.entries(genreCounts).forEach(([genre, count]) => {
                const percentage = Math.round((count / maxGenreCount) * 100);
                const barRow = document.createElement('div');
                barRow.className = 'chart-bar-row';
                barRow.innerHTML = `
                    <div class="chart-bar-label">${genre}</div>
                    <div class="chart-bar-outer">
                        <div class="chart-bar-inner" style="width: ${percentage}%"></div>
                    </div>
                    <div class="chart-bar-value">${count}</div>
                `;
                chartContainer.appendChild(barRow);
            });
        }

        // Render Recently Added Books (max 3 items)
        const recentBooks = [...books].sort((a,b) => new Date(b.addedDate) - new Date(a.addedDate)).slice(0, 3);
        const recentContainer = document.getElementById('recent-books-list');
        if (recentContainer) {
            recentContainer.innerHTML = '';
            recentBooks.forEach(book => {
                const item = document.createElement('div');
                item.className = 'recent-book-card';
                
                const coverSrc = book.coverUrl || (book.isbn ? `https://covers.openlibrary.org/b/isbn/${book.isbn.replace(/[-\s]/g, '')}-M.jpg` : '');
                const gradientBg = GoogleBooksAPI.getGradientForGenre(book.title, book.genre);

                item.innerHTML = `
                    <div class="recent-book-cover-container" style="position: relative; width: 48px; height: 64px; border-radius: var(--border-radius-sm); overflow: hidden; flex-shrink: 0; display: flex; align-items: center; justify-content: center; background-color: var(--bg-main);">
                        ${coverSrc ? `
                            <img class="recent-book-cover-img" src="${coverSrc}" alt="${book.title}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                        ` : ''}
                        <div class="recent-book-cover-fallback" style="background: ${gradientBg}; width: 100%; height: 100%; display: ${coverSrc ? 'none' : 'flex'}; align-items: center; justify-content: center; color: white; font-size: 11px; font-weight: bold;">
                            <span>${book.title.charAt(0)}</span>
                        </div>
                    </div>
                    <div class="recent-book-info">
                        <h4 class="recent-title">${book.title}</h4>
                        <p class="recent-author">${book.author}</p>
                        <span class="badge badge-primary">${book.genre}</span>
                    </div>
                `;
                recentContainer.appendChild(item);
            });
        }

        // Render User personal summaries if logged in as Member
        const currentUser = DB.getCurrentUser();
        if (currentUser && currentUser.role === 'member') {
            const myLoans = activeLoans.filter(l => l.memberId === currentUser.id);
            const myFines = myLoans.reduce((sum, l) => sum + l.fineAmount, 0);
            const myReservations = DB.getReservations().filter(r => r.memberId === currentUser.id && r.status === 'pending');

            document.getElementById('member-stat-borrowed').textContent = myLoans.length;
            document.getElementById('member-stat-fines').textContent = `$${myFines.toFixed(2)}`;
            document.getElementById('member-stat-reservations').textContent = myReservations.length;
            
            // Render upcoming deadlines
            const deadlinesContainer = document.getElementById('upcoming-deadlines');
            if (deadlinesContainer) {
                deadlinesContainer.innerHTML = '';
                const activeMyLoans = myLoans.filter(l => l.status === 'issued');
                if (activeMyLoans.length === 0) {
                    deadlinesContainer.innerHTML = '<p class="text-muted text-center py-3">No active borrowed books.</p>';
                } else {
                    activeMyLoans.forEach(loan => {
                        const dueDate = new Date(loan.dueDate);
                        const today = new Date(DB.getSettings().simulatedToday);
                        const diffTime = dueDate - today;
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        
                        let badgeClass = 'badge-success';
                        let badgeText = `${diffDays} days left`;
                        if (diffDays < 0) {
                            badgeClass = 'badge-danger';
                            badgeText = `${Math.abs(diffDays)} days overdue`;
                        } else if (diffDays <= 3) {
                            badgeClass = 'badge-warning';
                            badgeText = `Due in ${diffDays} days`;
                        }

                        const row = document.createElement('div');
                        row.className = 'deadline-row';
                        row.innerHTML = `
                            <div class="deadline-book-title">${loan.bookTitle}</div>
                            <div class="deadline-due-date">${new Date(loan.dueDate).toLocaleDateString()}</div>
                            <span class="badge ${badgeClass}">${badgeText}</span>
                        `;
                        deadlinesContainer.appendChild(row);
                    });
                }
            }
        }
    },

    renderCatalog() {
        const books = DB.getBooks();
        
        // Apply search and filter criteria
        let filtered = books.filter(b => {
            const matchesSearch = b.title.toLowerCase().includes(this.catalogSearch.toLowerCase()) || 
                                  b.author.toLowerCase().includes(this.catalogSearch.toLowerCase()) || 
                                  b.isbn.includes(this.catalogSearch);
            
            const matchesGenre = this.catalogGenre === 'All' || b.genre === this.catalogGenre;
            
            let matchesAvailability = true;
            if (this.catalogAvailability === 'Available') {
                matchesAvailability = b.available > 0;
            } else if (this.catalogAvailability === 'Out of Stock') {
                matchesAvailability = b.available === 0;
            }

            return matchesSearch && matchesGenre && matchesAvailability;
        });

        // Pagination Calculations
        const totalItems = filtered.length;
        const totalPages = Math.ceil(totalItems / this.booksPerPage) || 1;
        if (this.booksPage > totalPages) this.booksPage = totalPages;
        
        const start = (this.booksPage - 1) * this.booksPerPage;
        const paginated = filtered.slice(start, start + this.booksPerPage);

        const grid = document.getElementById('catalog-grid');
        if (!grid) return;
        // Show skeleton placeholders while data loads
        if (window.Animations && typeof Animations.showSkeleton === 'function') {
          Animations.showSkeleton(grid, 6);
        }
        // Simulate async loading delay
        setTimeout(() => {
          grid.innerHTML = '';
          if (paginated.length === 0) {
            grid.innerHTML = `<div class="no-results-card">No books found matching the filter criteria.</div>`;
            document.getElementById('catalog-pagination').innerHTML = '';
            return;
          }
          const currentUser = DB.getCurrentUser();
          const isAdmin = currentUser && currentUser.role === 'admin';
          paginated.forEach(book => {
            const card = document.createElement('div');
            card.className = 'book-card';
            const coverSrc = book.coverUrl || (book.isbn ? `https://covers.openlibrary.org/b/isbn/${book.isbn.replace(/[-\\s]/g, '')}-L.jpg` : '');
            const gradientBg = GoogleBooksAPI.getGradientForGenre(book.title, book.genre);
            const availabilityBadge = book.available > 0 ?
                `<span class="badge badge-success">Available (${book.available}/${book.quantity})</span>` :
                `<span class="badge badge-danger">Out of Stock (${book.available}/${book.quantity})</span>`;

            let actionButtons = '';
            if (isAdmin) {
                actionButtons = `
                    <button class="btn btn-sm btn-outline-primary" onclick="App.editBookOpen('${book.id}')">Edit</button>
                    <button class="btn btn-sm btn-outline-danger" onclick="App.deleteBook('${book.id}')">Delete</button>
                    <button class="btn btn-sm btn-primary" onclick="App.issueBookOpen('${book.id}')" ${book.available === 0 ? 'disabled' : ''}>Issue</button>
                `;
            } else if (currentUser) {
                // If member
                const isReserved = DB.getReservations().some(r => r.bookId === book.id && r.memberId === currentUser.id && r.status === 'pending');
                const isBorrowed = DB.getLoans().some(l => l.bookId === book.id && l.memberId === currentUser.id && l.status === 'issued');

                if (isBorrowed) {
                    actionButtons = `<span class="action-info text-info">Currently Borrowed</span>`;
                } else if (book.available > 0) {
                    actionButtons = `<button class="btn btn-sm btn-primary w-100" onclick="App.memberBorrowBook('${book.id}')">Borrow Now</button>`;
                } else if (isReserved) {
                    actionButtons = `<button class="btn btn-sm btn-outline-secondary w-100" disabled>Reserved</button>`;
                } else {
                    actionButtons = `<button class="btn btn-sm btn-secondary w-100" onclick="App.memberReserveBook('${book.id}')">Reserve Hold</button>`;
                }
            }

            card.innerHTML = `
                <div class="book-card-cover-container">
                    ${coverSrc ? `
                        <img class="book-card-cover-img" src="${coverSrc}" alt="${book.title}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    ` : ''}
                    <div class="book-card-cover-fallback" style="background: ${gradientBg}; display: ${coverSrc ? 'none' : 'flex'};">
                        <span class="placeholder-title">${book.title}</span>
                    </div>
                </div>
                <div class="book-card-body">
                    <div class="book-card-header">
                        <span class="book-card-genre">${book.genre}</span>
                        ${availabilityBadge}
                    </div>
                    <h3 class="book-card-title">${book.title}</h3>
                    <p class="book-card-author">By ${book.author}</p>
                    <p class="book-card-isbn">ISBN: ${book.isbn}</p>
                    <p class="book-card-desc">${book.description ? book.description.substring(0, 85) + '...' : 'No description available.'}</p>
                    <div class="book-card-actions">
                        ${actionButtons}
                    </div>
                </div>
            `;
            grid.appendChild(card);
            if (window.Animations && typeof Animations.applyCardHover === 'function') {
                Animations.applyCardHover(card);
            }
        });

        // Render Pagination Controls
        this.renderPagination('catalog-pagination', this.booksPage, totalPages, (newPage) => {
            this.booksPage = newPage;
            this.renderCatalog();
        });
        }, 300);
    },

    renderMembers() {
        const members = DB.getMembers().filter(m => m.role === 'member');
        
        // Search Filter
        const searchInput = document.getElementById('member-search-input');
        const filterVal = searchInput ? searchInput.value.toLowerCase() : '';
        const filtered = members.filter(m => 
            m.name.toLowerCase().includes(filterVal) || 
            m.email.toLowerCase().includes(filterVal) || 
            m.username.toLowerCase().includes(filterVal)
        );

        // Pagination
        const totalItems = filtered.length;
        const totalPages = Math.ceil(totalItems / this.membersPerPage) || 1;
        if (this.membersPage > totalPages) this.membersPage = totalPages;
        
        const start = (this.membersPage - 1) * this.membersPerPage;
        const paginated = filtered.slice(start, start + this.membersPerPage);

        const tbody = document.getElementById('members-table-body');
        if (!tbody) return;

        // Show skeleton rows while loading
        if (window.Animations && typeof Animations.showSkeleton === 'function') {
            Animations.showSkeleton(tbody, this.membersPerPage);
        }

        // Simulate async loading delay
        setTimeout(() => {
            tbody.innerHTML = '';
            if (paginated.length === 0) {
                tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4">No members found.</td></tr>`;
                document.getElementById('members-pagination').innerHTML = '';
                return;
            }

            paginated.forEach(member => {
                const activeLoans = DB.getLoans().filter(l => l.memberId === member.id && l.status === 'issued');
                const totalFines = activeLoans.reduce((sum, l) => sum + l.fineAmount, 0);

                const row = document.createElement('tr');
                row.innerHTML = `
                    <td><strong>${member.id}</strong></td>
                    <td>
                        <div class="table-user-info">
                            <div class="user-avatar">${member.name.charAt(0)}</div>
                            <div>
                                <div class="user-name">${member.name}</div>
                                <div class="user-username">@${member.username}</div>
                            </div>
                        </div>
                    </td>
                    <td>${member.email}</td>
                    <td>${new Date(member.registeredDate).toLocaleDateString()}</td>
                    <td>
                        <span class="badge ${activeLoans.length > 0 ? 'badge-primary' : 'badge-secondary'}">
                            ${activeLoans.length} borrowed
                        </span>
                    </td>
                    <td>
                        <span class="badge ${totalFines > 0 ? 'badge-danger' : 'badge-success'}">
                            $${totalFines.toFixed(2)}
                        </span>
                    </td>
                `;
                tbody.appendChild(row);
            });

            // Render Pagination Controls
            this.renderPagination('members-pagination', this.membersPage, totalPages, (newPage) => {
                this.membersPage = newPage;
                this.renderMembers();
            });
        }, 300);
    },
    renderAnnouncements() {
        const announcements = Announcements.getAll();
        const container = document.getElementById('announcements-list');
        if (!container) return;
        container.innerHTML = '';
        if (announcements.length === 0) {
            container.innerHTML = `<div class="p-3 text-center text-muted">No announcements available.</div>`;
            return;
        }
        const hasUnread = announcements.some(a => !a.read);
        if (hasUnread) {
            const markAllBtn = document.createElement('button');
            markAllBtn.className = 'btn btn-sm btn-primary mb-3';
            markAllBtn.textContent = 'Mark All as Read';
            markAllBtn.addEventListener('click', () => {
                announcements.filter(a => !a.read).forEach(a => Announcements.markAsRead(a.id));
            });
            container.appendChild(markAllBtn);
        }
        announcements.forEach(ann => {
            const card = document.createElement('div');
            card.className = `announcement-card ${ann.read ? 'read' : 'unread'}`;
            const timeStr = new Date(ann.timestamp).toLocaleString();
            const markBtn = ann.read ? '' : `<button class="btn btn-sm btn-outline-primary ms-2" onclick="Announcements.markAsRead('${ann.id}')">Mark as Read</button>`;
            card.innerHTML = `
                <div class="announcement-header">
                    <strong class="announcement-title">${ann.title}</strong>
                    <span class="announcement-time text-muted ms-2">${timeStr}</span>
                    ${markBtn}
                </div>
                <div class="announcement-content mt-2">${ann.content}</div>
            `;
            container.appendChild(card);
        });
        if (window.Animations && typeof Animations.applyCardHover === 'function') {
            document.querySelectorAll('.announcement-card').forEach(card => Animations.applyCardHover(card));
        }
    },
    renderLoans() {
        const loans = DB.getLoans();
        const currentUser = DB.getCurrentUser();
        const isAdmin = currentUser && currentUser.role === 'admin';

        // If regular member, only show their personal logs
        let filteredLoans = isAdmin ? loans : loans.filter(l => l.memberId === currentUser.id);

        // Sort by issueDate descending so fresh logs appear first
        filteredLoans.sort((a,b) => new Date(b.issueDate) - new Date(a.issueDate));

        const tbody = document.getElementById('loans-table-body');
        if (!tbody) return;

        tbody.innerHTML = '';
        if (filteredLoans.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4">No transaction logs available.</td></tr>`;
            return;
        }

        filteredLoans.forEach(loan => {
            const issueDate = new Date(loan.issueDate).toLocaleDateString();
            const dueDate = new Date(loan.dueDate).toLocaleDateString();
            const returnDate = loan.returnDate ? new Date(loan.returnDate).toLocaleDateString() : '-';
            
            let statusBadge = '';
            let actionBtn = '';

            if (loan.status === 'returned') {
                statusBadge = '<span class="badge badge-success">Returned</span>';
            } else {
                // Check if overdue
                const today = new Date(DB.getSettings().simulatedToday);
                const due = new Date(loan.dueDate);
                if (today > due) {
                    statusBadge = '<span class="badge badge-danger">Overdue</span>';
                } else {
                    statusBadge = '<span class="badge badge-primary">Active</span>';
                }

                if (isAdmin) {
                    actionBtn = `<button class="btn btn-sm btn-outline-success" onclick="App.returnBook('${loan.id}')">Return Book</button>`;
                } else if (loan.fineAmount > 0) {
                    actionBtn = `<button class="btn btn-sm btn-danger" onclick="App.payFineOpen('${loan.id}')">Pay Fine ($${loan.fineAmount.toFixed(2)})</button>`;
                }
            }

            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${loan.id}</strong></td>
                <td>
                    <div>
                        <div class="font-medium">${loan.bookTitle}</div>
                        <div class="text-muted text-xs">ID: ${loan.bookId}</div>
                    </div>
                </td>
                <td>
                    <div>
                        <div class="font-medium">${loan.memberName}</div>
                        <div class="text-muted text-xs">ID: ${loan.memberId}</div>
                    </div>
                </td>
                <td>${issueDate}</td>
                <td>${dueDate}</td>
                <td>${returnDate}</td>
                <td>
                    <div class="d-flex align-items-center gap-sm">
                        ${statusBadge}
                        ${loan.fineAmount > 0 ? `<span class="text-danger font-medium font-mono">$${loan.fineAmount.toFixed(2)}</span>` : ''}
                    </div>
                </td>
                ${isAdmin || (!isAdmin && loan.fineAmount > 0) ? `<td>${actionBtn}</td>` : '<td>-</td>'}
            `;
            tbody.appendChild(row);
        });
    },

    renderReservations() {
        const reservations = DB.getReservations();
        const currentUser = DB.getCurrentUser();
        const isAdmin = currentUser && currentUser.role === 'admin';

        // Filter based on roles
        let filtered = isAdmin ? reservations : reservations.filter(r => r.memberId === currentUser.id);

        // Sort by requestDate descending
        filtered.sort((a,b) => new Date(b.requestDate) - new Date(a.requestDate));

        const tbody = document.getElementById('reservations-table-body');
        if (!tbody) return;

        // Show skeleton rows while loading
        if (window.Animations && typeof Animations.showSkeleton === 'function') {
            Animations.showSkeleton(tbody, 5);
        }

        // Simulate async loading delay
        setTimeout(() => {
            tbody.innerHTML = '';
            if (filtered.length === 0) {
                tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4">No reservation logs available.</td></tr>`;
                return;
            }

            filtered.forEach(res => {
                const reqDate = new Date(res.requestDate).toLocaleDateString();
                let badgeClass = 'badge-warning';
                if (res.status === 'ready') badgeClass = 'badge-success';
                if (res.status === 'completed') badgeClass = 'badge-primary';
                if (res.status === 'cancelled') badgeClass = 'badge-secondary';

                let actionBtn = '';
                if (res.status === 'pending' || res.status === 'ready') {
                    if (isAdmin && res.status === 'ready') {
                        actionBtn = `<button class="btn btn-sm btn-primary" onclick="App.issueReservedBook('${res.id}')">Convert to Loan</button>`;
                    }
                    actionBtn += `<button class="btn btn-sm btn-outline-danger ms-xs" onclick="App.cancelReservation('${res.id}')">Cancel</button>`;
                }

                const row = document.createElement('tr');
                row.innerHTML = `
                    <td><strong>${res.id}</strong></td>
                    <td>${res.bookTitle}</td>
                    <td>${res.memberName}</td>
                    <td>${reqDate}</td>
                    <td><span class="badge ${badgeClass}">${res.status.toUpperCase()}</span></td>
                    <td>${actionBtn || '-'}</td>
                `;
                tbody.appendChild(row);
            });
        }, 300);
    },

    renderPagination(containerId, currentPage, totalPages, onPageChange) {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = '';
        if (totalPages <= 1) return;

        const prevBtn = document.createElement('button');
        prevBtn.className = 'btn btn-pagination';
        prevBtn.disabled = currentPage === 1;
        prevBtn.textContent = '◀';
        prevBtn.addEventListener('click', () => onPageChange(currentPage - 1));
        container.appendChild(prevBtn);

        for (let i = 1; i <= totalPages; i++) {
            const pageBtn = document.createElement('button');
            pageBtn.className = `btn btn-pagination ${i === currentPage ? 'active' : ''}`;
            pageBtn.textContent = i;
            pageBtn.addEventListener('click', () => onPageChange(i));
            container.appendChild(pageBtn);
        }

        const nextBtn = document.createElement('button');
        nextBtn.className = 'btn btn-pagination';
        nextBtn.disabled = currentPage === totalPages;
        nextBtn.textContent = '▶';
        nextBtn.addEventListener('click', () => onPageChange(currentPage + 1));
        container.appendChild(nextBtn);
    },

    // Render Inbox notifications simulated drawer
    renderEmailSimulator() {
        const emails = DB.getEmails();
        const list = document.getElementById('simulated-emails-list');
        const badge = document.getElementById('email-badge');

        if (badge) {
            badge.textContent = emails.length;
            badge.style.display = emails.length > 0 ? 'inline-block' : 'none';
        }

        if (!list) return;

        list.innerHTML = '';
        if (emails.length === 0) {
            list.innerHTML = '<div class="p-3 text-center text-muted">Inbox is empty. No notifications sent yet.</div>';
            return;
        }

        emails.forEach(email => {
            const div = document.createElement('div');
            div.className = `email-item email-${email.type}`;
            div.innerHTML = `
                <div class="email-header">
                    <span class="email-subject">${email.subject}</span>
                    <span class="email-time">${new Date(email.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
                <div class="email-meta">To: ${email.recipientName} (${email.recipientEmail})</div>
                <div class="email-body">${email.body.replace(/\n/g, '<br>')}</div>
            `;
            list.appendChild(div);
        });
    },

    // CSV Data Export Helpers
    exportCSV(headers, data, filename) {
        let csvContent = "data:text/csv;charset=utf-8,";
        
        // Add Header row
        csvContent += headers.join(",") + "\r\n";
        
        // Add Data rows
        data.forEach(row => {
            const line = headers.map(header => {
                let cell = row[header] === undefined || row[header] === null ? '' : String(row[header]);
                // Escape quotes
                cell = cell.replace(/"/g, '""');
                // Quote cells containing commas
                if (cell.includes(',')) {
                    cell = `"${cell}"`;
                }
                return cell;
            });
            csvContent += line.join(",") + "\r\n";
        });
        
        // Trigger file download in browser
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        Toasts.success(`Data exported successfully as ${filename}`);
    },

    exportBooksCSV() {
        const books = DB.getBooks();
        const headers = ['id', 'title', 'author', 'genre', 'isbn', 'quantity', 'available'];
        this.exportCSV(headers, books, 'books_catalog.csv');
    },

    exportMembersCSV() {
        const members = DB.getMembers().filter(m => m.role === 'member');
        const headers = ['id', 'name', 'username', 'email', 'status', 'registeredDate'];
        this.exportCSV(headers, members, 'members_list.csv');
    },

    printPDF(title, contentSelector) {
        const printContent = document.querySelector(contentSelector).innerHTML;
        const originalContent = document.body.innerHTML;
        
        // Create custom printing page overlay dynamically
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
            <head>
                <title>${title}</title>
                <style>
                    body { font-family: sans-serif; padding: 40px; color: #1a202c; }
                    h1 { margin-bottom: 20px; font-size: 24px; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                    th, td { border: 1px solid #cbd5e0; padding: 10px; text-align: left; }
                    th { background-color: #f7fafc; font-weight: bold; }
                    .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; text-transform: uppercase; }
                    .badge-success { background-color: #c6f6d5; color: #22543d; }
                    .badge-danger { background-color: #fed7d7; color: #742a2a; }
                    .badge-primary { background-color: #ebf8ff; color: #2b6cb0; }
                    .badge-secondary { background-color: #edf2f7; color: #4a5568; }
                </style>
            </head>
            <body>
                <h1>${title}</h1>
                <div>${printContent}</div>
                <script>
                    window.onload = function() {
                        window.print();
                        setTimeout(() => window.close(), 500);
                    }
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
        Toasts.success("Print dialog opened successfully.");
    }
};

window.UI = UI;
