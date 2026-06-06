/* Core Application Controller */

const App = {
    selectedBookId: null, // Track currently edited book ID
    selectedLoanId: null, // Track loan for fine payments

    init() {
        // Restore session if rememberMe was active
        const remembered = localStorage.getItem('lms_remember_session');
        if (remembered) {
            try {
                const session = JSON.parse(remembered);
                const members = DB.getMembers();
                const user = members.find(m => m.email.toLowerCase() === session.email.toLowerCase() && m.role === session.role);
                if (user && user.status !== 'suspended') {
                    DB.setCurrentUser(user);
                } else {
                    DB.setCurrentUser(null);
                    localStorage.removeItem('lms_remember_session');
                }
            } catch (e) {
                console.error('Error restoring remembered session:', e);
                DB.setCurrentUser(null);
                localStorage.removeItem('lms_remember_session');
            }
        } else {
            DB.setCurrentUser(null);
        }

        try {
            UI.init();
        } catch (e) {
            console.error('UI.init() failed:', e);
        }

        this.setupAuth();

        try {
            this.setupFormValidators();
        } catch (e) {
            console.error('setupFormValidators failed:', e);
        }

        // Fallback: attach direct login/register handlers in case FormValidator failed
        this.setupDirectAuthHandlers();

        try {
            if (window.Profile && typeof Profile.init === 'function') {
                Profile.init();
            }
        } catch (e) {
            console.error('Profile.init failed:', e);
        }

        try {
            this.setupBookCoverLookup();
            this.listenToSimulatedEmails();
            
            // Initial render of emails
            UI.renderEmailSimulator();
        } catch (e) {
            console.error('Post-auth init failed:', e);
        }
        
        // Setup Date Simulator listener
        const dateInput = document.getElementById('settings-simulated-date');
        if (dateInput) {
            dateInput.value = DB.getSettings().simulatedToday;
            dateInput.addEventListener('change', (e) => {
                this.updateSimulatedDate(e.target.value);
            });
        }

        // Auto-fetch missing covers for seeded/existing books in the background
        this.autoFetchMissingCovers();

        // Handle URL parameters login fallback/autofill
        this.handleUrlParamsLogin();

        // Setup Forgot Password form submission handler (routes legacy calls to new flow)
        const forgotForm = document.getElementById('form-forgot-password');
        if (forgotForm) {
            forgotForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const emailInput = document.getElementById('forgot-email');
                const email = emailInput ? emailInput.value.trim() : '';
                if (email) {
                    this.showSubmitSpinner(forgotForm, () => {
                        this.handleForgotStep1(email);
                        if (typeof closeForgotModal === 'function') closeForgotModal();
                        if (emailInput) emailInput.value = '';
                    });
                } else {
                    Toasts.error('Please enter your email address.');
                }
            });
        }

        // Rotate brand tagline inside left brand panel
        this.rotateTagline();

        // Bind focus transitions to simulated 2FA Modal code digits
        this.setupOTPBehavior();

        console.log('App.init() completed successfully');
    },

    /**
     * Fallback direct auth handlers - ensures login/register work even if
     * FormValidator.setup had issues.
     */
    setupDirectAuthHandlers() {
        const libLoginForm = document.getElementById('form-login-librarian');
        if (libLoginForm) {
            libLoginForm.addEventListener('submit', (e) => {
                if (libLoginForm.classList.contains('is-valid-form')) return; 
                e.preventDefault();
                const email = document.getElementById('login-lib-email').value.trim();
                const password = document.getElementById('login-lib-password').value;
                const rememberMe = document.getElementById('login-lib-remember')?.checked || false;
                if (email && password) {
                    this.showSubmitSpinner(libLoginForm, () => {
                        this.login(email, password, 'admin', rememberMe);
                    });
                } else {
                    Toasts.error('Please enter both email and password.');
                }
            });
        }

        const memLoginForm = document.getElementById('form-login-member');
        if (memLoginForm) {
            memLoginForm.addEventListener('submit', (e) => {
                if (memLoginForm.classList.contains('is-valid-form')) return;
                e.preventDefault();
                const email = document.getElementById('login-mem-email').value.trim();
                const password = document.getElementById('login-mem-password').value;
                const rememberMe = document.getElementById('login-mem-remember')?.checked || false;
                if (email && password) {
                    this.showSubmitSpinner(memLoginForm, () => {
                        this.login(email, password, 'member', rememberMe);
                    });
                } else {
                    Toasts.error('Please enter both email and password.');
                }
            });
        }

        const registerForm = document.getElementById('form-register');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => {
                if (registerForm.classList.contains('is-valid-form')) return;
                e.preventDefault();
                const name = document.getElementById('register-name').value.trim();
                const email = document.getElementById('register-email').value.trim();
                const phone = document.getElementById('register-phone').value.trim();
                const password = document.getElementById('register-password').value;
                const confirmPassword = document.getElementById('register-confirm-password').value;
                const address = document.getElementById('register-address').value.trim();
                if (name && email && phone && password && confirmPassword && address) {
                    this.showSubmitSpinner(registerForm, () => {
                        this.register({ name, email, phone, password, confirmPassword, address });
                    });
                } else {
                    Toasts.error('Please fill in all registration fields.');
                }
            });
        }

        const forgotStep1Form = document.getElementById('form-forgot-step1');
        if (forgotStep1Form) {
            forgotStep1Form.addEventListener('submit', (e) => {
                if (forgotStep1Form.classList.contains('is-valid-form')) return;
                e.preventDefault();
                const email = document.getElementById('reset-email-input').value.trim();
                if (email) {
                    this.showSubmitSpinner(forgotStep1Form, () => {
                        this.handleForgotStep1(email);
                    });
                } else {
                    Toasts.error('Please enter your email address.');
                }
            });
        }

        const forgotStep2Form = document.getElementById('form-forgot-step2');
        if (forgotStep2Form) {
            forgotStep2Form.addEventListener('submit', (e) => {
                if (forgotStep2Form.classList.contains('is-valid-form')) return;
                e.preventDefault();
                const password = document.getElementById('reset-new-password').value;
                const confirmPassword = document.getElementById('reset-confirm-password').value;
                if (password && confirmPassword) {
                    this.showSubmitSpinner(forgotStep2Form, () => {
                        this.handleForgotStep2(password, confirmPassword);
                    });
                } else {
                    Toasts.error('Please fill in both password fields.');
                }
            });
        }
    },

    async autoFetchMissingCovers() {
        const books = DB.getBooks();
        let updated = false;

        for (let i = 0; i < books.length; i++) {
            const book = books[i];
            if (!book.coverUrl || !book.coverUrl.startsWith('http')) {
                console.log(`Auto-fetching cover for "${book.title}"...`);
                let data = null;
                if (book.isbn) {
                    data = await GoogleBooksAPI.fetchBookInfo(book.isbn, true);
                }
                if (!data && book.title) {
                    data = await GoogleBooksAPI.fetchBookInfo(book.title, false);
                }

                if (data && data.coverUrl) {
                    book.coverUrl = data.coverUrl;
                    if (!book.description && data.description) {
                        book.description = data.description;
                    }
                    updated = true;
                }
            }
        }

        if (updated) {
            DB.saveBooks(books);
            UI.renderCatalog();
            UI.renderDashboard();
            console.log('Book covers auto-updated from Google Books API!');
        }
    },

    // Authentication Flows
    setupAuth() {
        const user = DB.getCurrentUser();
        const mainContainer = document.querySelector('.app-container');
        const loginContainer = document.querySelector('.auth-container');

        if (user) {
            // Logged In
            if (loginContainer) loginContainer.classList.add('hidden');
            if (mainContainer) mainContainer.classList.remove('hidden');
            
            // Adjust Sidebar navigation visibility depending on Role
            const memberNavs = document.querySelectorAll('.sidebar-nav-item[data-role="admin"]');
            memberNavs.forEach(nav => {
                nav.style.display = user.role === 'admin' ? 'flex' : 'none';
            });

            // Adjust user details card
            document.getElementById('user-profile-name').textContent = user.name;
            document.getElementById('user-profile-role').textContent = user.role.toUpperCase();
            document.getElementById('user-avatar-badge').textContent = user.name.charAt(0);

            // Hide/Show admin specific fields on views
            const adminSection = document.querySelectorAll('.admin-only');
            adminSection.forEach(el => {
                el.style.display = user.role === 'admin' ? '' : 'none';
            });

            const adminInline = document.querySelectorAll('.admin-only-inline');
            adminInline.forEach(el => {
                el.style.display = user.role === 'admin' ? 'inline-block' : 'none';
            });

            // Hide/Show member specific fields on views
            const memberSection = document.querySelectorAll('.member-only');
            memberSection.forEach(el => {
                el.style.display = user.role === 'member' ? '' : 'none';
            });

            const memberInline = document.querySelectorAll('.member-only-inline');
            memberInline.forEach(el => {
                el.style.display = user.role === 'member' ? 'inline-block' : 'none';
            });

            // Show email drawer button
            const emailTrigger = document.getElementById('btn-email-inbox-trigger');
            if (emailTrigger) emailTrigger.style.display = 'flex';

            // Go to Dashboard
            UI.switchTab('dashboard');
        } else {
            // Logged Out
            if (mainContainer) mainContainer.classList.add('hidden');
            if (loginContainer) loginContainer.classList.remove('hidden');

            // Hide email drawer button
            const emailTrigger = document.getElementById('btn-email-inbox-trigger');
            if (emailTrigger) emailTrigger.style.display = 'none';

            // Clear profile card details to prevent data leak
            const profileName = document.getElementById('user-profile-name');
            if (profileName) profileName.textContent = '';
            const profileRole = document.getElementById('user-profile-role');
            if (profileRole) profileRole.textContent = '';
            const avatarBadge = document.getElementById('user-avatar-badge');
            if (avatarBadge) avatarBadge.textContent = '';
        }
    },

    handleUrlParamsLogin() {
        const params = new URLSearchParams(window.location.search);
        const username = params.get('username');
        const password = params.get('password');
        const resetUserId = params.get('resetUserId');
        
        if (resetUserId) {
            const members = DB.getMembers();
            const user = members.find(m => m.id === resetUserId);
            if (user) {
                const resetUserIdEl = document.getElementById('reset-user-id');
                if (resetUserIdEl) {
                    resetUserIdEl.value = user.id;
                }
                // Clear URL search parameters to make it clean
                window.history.replaceState({}, document.title, window.location.pathname);
                if (typeof toggleAuthTab === 'function') {
                    toggleAuthTab('reset-step2');
                }
                Toasts.info('Direct recovery link active. Please enter your new password.');
            }
            return;
        }

        if (username && password) {
            const members = DB.getMembers();
            const user = members.find(m => 
                (m.username && m.username.toLowerCase() === username.toLowerCase()) || 
                (m.email && m.email.toLowerCase() === username.toLowerCase())
            );

            if (user) {
                let emailInput, passwordInput;
                const isLibrarian = user.role === 'admin';
                
                if (isLibrarian) {
                    if (typeof toggleAuthTab === 'function') toggleAuthTab('login-librarian');
                    emailInput = document.getElementById('login-lib-email');
                    passwordInput = document.getElementById('login-lib-password');
                } else {
                    if (typeof toggleAuthTab === 'function') toggleAuthTab('login-member');
                    emailInput = document.getElementById('login-mem-email');
                    passwordInput = document.getElementById('login-mem-password');
                }

                if (emailInput && passwordInput) {
                    emailInput.value = user.email;
                    passwordInput.value = password;
                }
                
                // Clear URL parameters
                window.history.replaceState({}, document.title, window.location.pathname);
                
                // Try to log in
                this.login(user.email, password, user.role);
            }
        }
    },

    login(email, password, expectedRole, rememberMe = false) {
        // Sanitize input fields against script injections
        const sanitizedEmail = this.sanitizeInput(email);
        const sanitizedPassword = this.sanitizeInput(password);

        // Check for active brute-force locks
        const lockout = this.getLockoutInfo(sanitizedEmail);
        if (lockout && lockout.lockedUntil > Date.now()) {
            const secondsLeft = Math.ceil((lockout.lockedUntil - Date.now()) / 1000);
            Toasts.error(`This account is locked. Please wait ${secondsLeft} seconds.`);
            this.showLockoutBanner(sanitizedEmail, lockout.lockedUntil);
            return;
        }

        const members = DB.getMembers();
        const user = members.find(m => m.email.toLowerCase() === sanitizedEmail.toLowerCase() && m.password === sanitizedPassword);
        
        if (user) {
            if (user.status === 'suspended') {
                Toasts.error('Your account is currently suspended. Please contact administration.');
                return;
            }
            
            // Enforce role check
            if (expectedRole && user.role !== expectedRole) {
                const roleName = expectedRole === 'admin' ? 'Librarian' : 'Member';
                Toasts.error(`Role mismatch: This login page is only for ${roleName}s.`);
                return;
            }

            // Clear any prior failure counts
            this.clearLockoutInfo(sanitizedEmail);
            
            // For admin/librarian logins, trigger simulated 2FA validation step
            if (user.role === 'admin') {
                const otp = Math.floor(100000 + Math.random() * 900000).toString();
                this.tempAdminLogin = { user, code: otp, rememberMe };
                
                // Clear any prior inputs in 2FA fields
                const wrapper = document.querySelector('.otp-inputs-wrapper');
                if (wrapper) {
                    wrapper.querySelectorAll('.otp-digit-input').forEach(inp => inp.value = '');
                }
                const combinedValue = document.getElementById('otp-combined-value');
                if (combinedValue) combinedValue.value = '';

                // Send simulated 2FA email alert
                EmailSimulator.send(
                    user.email,
                    user.name,
                    '2FA Verification Code',
                    `Dear ${user.name},\n\nYour 6-digit verification code is: ${otp}\n\nThis code will expire shortly.`,
                    'info'
                );

                UI.openModal('modal-admin-2fa');
                
                // Focus the first input digit box
                setTimeout(() => {
                    const firstInp = document.querySelector('.otp-digit-input[data-index="0"]');
                    if (firstInp) firstInp.focus();
                }, 100);
            } else {
                // If rememberMe was checked, save session persistence key
                if (rememberMe) {
                    localStorage.setItem('lms_remember_session', JSON.stringify({ email: user.email, role: user.role }));
                } else {
                    localStorage.removeItem('lms_remember_session');
                }
                
                DB.setCurrentUser(user);
                this.setupAuth();
                Toasts.success(`Welcome back, ${user.name}!`);
            }
        } else {
            // Track and increment failure counts
            this.registerFailedAttempt(sanitizedEmail);
        }
    },

    logout() {
        localStorage.removeItem('lms_remember_session');
        DB.setCurrentUser(null);
        this.setupAuth();
        Toasts.info('Logged out successfully.');
    },

    register(data) {
        // Sanitize registration input details against HTML markup injection
        const sanitizedName = this.sanitizeInput(data.name);
        const sanitizedEmail = this.sanitizeInput(data.email);
        const sanitizedPhone = this.sanitizeInput(data.phone);
        const sanitizedPassword = this.sanitizeInput(data.password);
        const sanitizedConfirmPassword = this.sanitizeInput(data.confirmPassword);
        const sanitizedAddress = this.sanitizeInput(data.address);

        const members = DB.getMembers();
        
        // Compare password and confirm password
        if (sanitizedPassword !== sanitizedConfirmPassword) {
            Toasts.error('Passwords do not match.');
            return;
        }

        // Email check
        if (members.some(m => m.email.toLowerCase() === sanitizedEmail.toLowerCase())) {
            Toasts.error('Email address already registered.');
            return;
        }

        // Validate phone (exactly 10 digits)
        if (!/^\d{10}$/.test(sanitizedPhone)) {
            Toasts.error('Contact number must be exactly 10 digits.');
            return;
        }

        // Validate password length
        if (sanitizedPassword.length < 3 || sanitizedPassword.length > 5) {
            Toasts.error('Password must be between 3 and 5 characters.');
            return;
        }

        // Generate username from email
        const username = sanitizedEmail.split('@')[0];

        const newMember = {
            id: DB.generateId('M', members),
            name: sanitizedName,
            email: sanitizedEmail,
            username: username,
            password: sanitizedPassword,
            role: 'member',
            registeredDate: new Date(DB.getSettings().simulatedToday).toISOString(),
            status: 'active',
            avatar: '',
            phone: sanitizedPhone || '',
            address: sanitizedAddress || '',
            wishlist: [],
            readingHistory: [],
            reviews: [],
            renewalsCount: 0
        };

        members.push(newMember);
        DB.saveMembers(members);
        
        // Log Simulated Email
        try {
            EmailSimulator.sendWelcome(newMember);
        } catch(e) {
            console.warn('Email simulation failed:', e);
        }

        Toasts.success(`Registration successful! Welcome, ${sanitizedName}!`);
        
        // Auto-login the newly registered member
        DB.setCurrentUser(newMember);
        this.setupAuth();
    },

    handleForgotStep1(email) {
        const members = DB.getMembers();
        let userRecord = null;
        
        // Check admin email
        if (email.toLowerCase() === 'admin@library.com') {
            userRecord = members.find(m => m.role === 'admin');
            if (!userRecord) {
                // If admin record not in DB for some reason, mock one
                userRecord = { id: 'M001', name: 'Library Admin', email: 'admin@library.com' };
            }
        } else {
            userRecord = members.find(m => m.email.toLowerCase() === email.toLowerCase());
        }

        if (userRecord) {
            // Set hidden field value
            const resetUserIdEl = document.getElementById('reset-user-id');
            if (resetUserIdEl) {
                resetUserIdEl.value = userRecord.id;
            }
            
            // Send simulated email
            const resetLink = `${window.location.origin}${window.location.pathname}?resetUserId=${userRecord.id}`;
            const subject = `Password Reset Request`;
            const body = `Dear ${userRecord.name},\n\nWe received a request to reset your password for Apex Library System.\n\nYou can proceed with setting a new password in the portal, or use this direct reset link:\n\n${resetLink}\n\nBest regards,\nThe Apex Library Team`;
            
            EmailSimulator.send(userRecord.email, userRecord.name, subject, body, 'info');
            Toasts.success('Recovery link sent to simulated inbox! Please set your new password.');
            
            // Advance to Step 2
            if (typeof toggleAuthTab === 'function') {
                toggleAuthTab('reset-step2');
            }
        } else {
            Toasts.error('No registered account matches that email address.');
        }
    },

    handleForgotStep2(password, confirmPassword) {
        const resetUserIdEl = document.getElementById('reset-user-id');
        const userId = resetUserIdEl ? resetUserIdEl.value : '';

        if (!userId) {
            Toasts.error('Invalid or expired reset session. Please start over.');
            if (typeof toggleAuthTab === 'function') {
                toggleAuthTab('reset-step1');
            }
            return;
        }

        if (password !== confirmPassword) {
            Toasts.error('Passwords do not match.');
            return;
        }

        if (password.length < 3 || password.length > 5) {
            Toasts.error('Password must be between 3 and 5 characters.');
            return;
        }

        const members = DB.getMembers();
        const user = members.find(m => m.id === userId);

        if (user) {
            user.password = password;
            DB.saveMembers(members);
            Toasts.success('Password updated successfully! Please login with your new password.');
            
            // Clear input fields
            const resetNewPasswordEl = document.getElementById('reset-new-password');
            const resetConfirmPasswordEl = document.getElementById('reset-confirm-password');
            if (resetNewPasswordEl) resetNewPasswordEl.value = '';
            if (resetConfirmPasswordEl) resetConfirmPasswordEl.value = '';
            if (resetUserIdEl) resetUserIdEl.value = '';

            // Redirect to Member Login Card
            if (typeof toggleAuthTab === 'function') {
                toggleAuthTab('login-member');
            }
        } else {
            Toasts.error('User not found.');
        }
    },

    // Date Simulation
    updateSimulatedDate(newDateString) {
        if (!newDateString) return;
        const settings = DB.getSettings();
        settings.simulatedToday = newDateString;
        DB.saveSettings(settings);
        
        // Trigger auto recalculated fines
        DB.recalculateFines();
        
        // Refresh Current view
        const activeNav = document.querySelector('.sidebar-nav-item.active');
        if (activeNav) {
            const tabId = activeNav.getAttribute('data-tab');
            UI.switchTab(tabId);
        }
        
        Toasts.success(`System simulated date set to ${newDateString}`);
    },

    // Book cover fetching triggers
    setupBookCoverLookup() {
        const handleLookup = async (isbnVal, titleVal, previewImg, placeholderDiv, inputUrlField) => {
            if (!isbnVal && !titleVal) return;
            
            // Show loading skeleton simulation
            placeholderDiv.innerHTML = '<div class="loader"></div>';
            
            let data = null;
            if (isbnVal && isbnVal.length >= 10) {
                data = await GoogleBooksAPI.fetchBookInfo(isbnVal, true);
            }
            if (!data && titleVal) {
                data = await GoogleBooksAPI.fetchBookInfo(titleVal, false);
            }

            if (data && data.coverUrl) {
                previewImg.src = data.coverUrl;
                previewImg.classList.remove('hidden');
                placeholderDiv.classList.add('hidden');
                inputUrlField.value = data.coverUrl;
                
                // If adding, pre-fill form fields if they are empty
                const form = previewImg.closest('form');
                if (form) {
                    if (form.querySelector('[name="title"]') && !form.querySelector('[name="title"]').value) {
                        form.querySelector('[name="title"]').value = data.title;
                    }
                    if (form.querySelector('[name="author"]') && !form.querySelector('[name="author"]').value) {
                        form.querySelector('[name="author"]').value = data.authors;
                    }
                    if (form.querySelector('[name="description"]') && !form.querySelector('[name="description"]').value) {
                        form.querySelector('[name="description"]').value = data.description;
                    }
                }
            } else {
                // If API fails, show standard custom gradients
                previewImg.src = '';
                previewImg.classList.add('hidden');
                placeholderDiv.classList.remove('hidden');
                placeholderDiv.innerHTML = `<span>📖 No Cover Found</span>`;
                inputUrlField.value = '';
            }
        };

        // Hook up lookup elements for Add Book Form
        const addForm = document.getElementById('form-add-book');
        if (addForm) {
            const isbnInput = addForm.querySelector('[name="isbn"]');
            const titleInput = addForm.querySelector('[name="title"]');
            const previewImg = addForm.querySelector('.cover-preview-img');
            const placeholderDiv = addForm.querySelector('.cover-placeholder');
            const inputUrlField = addForm.querySelector('[name="coverUrl"]');

            const triggerLookup = () => {
                handleLookup(isbnInput.value, titleInput.value, previewImg, placeholderDiv, inputUrlField);
            };

            isbnInput.addEventListener('blur', triggerLookup);
            titleInput.addEventListener('blur', triggerLookup);
        }

        // Hook up lookup elements for Edit Book Form
        const editForm = document.getElementById('form-edit-book');
        if (editForm) {
            const isbnInput = editForm.querySelector('[name="isbn"]');
            const titleInput = editForm.querySelector('[name="title"]');
            const previewImg = editForm.querySelector('.cover-preview-img');
            const placeholderDiv = editForm.querySelector('.cover-placeholder');
            const inputUrlField = editForm.querySelector('[name="coverUrl"]');

            const triggerLookup = () => {
                handleLookup(isbnInput.value, titleInput.value, previewImg, placeholderDiv, inputUrlField);
            };

            isbnInput.addEventListener('blur', triggerLookup);
            titleInput.addEventListener('blur', triggerLookup);
        }
    },

    // Form Submissions Validators set    setupFormValidators() {
        // Librarian Login
        const libLoginForm = document.getElementById('form-login-librarian');
        if (libLoginForm) {
            FormValidator.setup(libLoginForm, {
                email: ['required', 'email'],
                password: ['required']
            }, (data) => {
                const rememberMe = document.getElementById('login-lib-remember')?.checked || false;
                this.showSubmitSpinner(libLoginForm, () => {
                    this.login(data.email, data.password, 'admin', rememberMe);
                });
            });
        }

        // Member Login
        const memLoginForm = document.getElementById('form-login-member');
        if (memLoginForm) {
            FormValidator.setup(memLoginForm, {
                email: ['required', 'email'],
                password: ['required']
            }, (data) => {
                const rememberMe = document.getElementById('login-mem-remember')?.checked || false;
                this.showSubmitSpinner(memLoginForm, () => {
                    this.login(data.email, data.password, 'member', rememberMe);
                });
            });
        }

        // Auth Register
        const registerForm = document.getElementById('form-register');
        if (registerForm) {
            FormValidator.setup(registerForm, {
                name: ['required', { type: 'minLength', arg: 3 }],
                email: ['required', 'email'],
                phone: ['required', 'phone'],
                password: ['required', 'password'],
                confirmPassword: ['required'],
                address: ['required']
            }, (data) => {
                this.showSubmitSpinner(registerForm, () => {
                    this.register(data);
                });
            });
        }

        // Forgot Password Step 1
        const forgotStep1Form = document.getElementById('form-forgot-step1');
        if (forgotStep1Form) {
            FormValidator.setup(forgotStep1Form, {
                email: ['required', 'email']
            }, (data) => {
                this.showSubmitSpinner(forgotStep1Form, () => {
                    this.handleForgotStep1(data.email);
                });
            });
        }

        // Forgot Password Step 2
        const forgotStep2Form = document.getElementById('form-forgot-step2');
        if (forgotStep2Form) {
            FormValidator.setup(forgotStep2Form, {
                password: ['required', 'password'],
                confirmPassword: ['required']
            }, (data) => {
                this.showSubmitSpinner(forgotStep2Form, () => {
                    this.handleForgotStep2(data.password, data.confirmPassword);
                });
            });
        }

        // Add Book
        const addBookForm = document.getElementById('form-add-book');
        FormValidator.setup(addBookForm, {
            title: ['required'],
            author: ['required'],
            genre: ['required'],
            isbn: ['required', 'isbn'],
            quantity: ['required', { type: 'min', arg: 1 }]
        }, (data) => {
            this.addBook(data);
        });

        // Edit Book
        const editBookForm = document.getElementById('form-edit-book');
        FormValidator.setup(editBookForm, {
            title: ['required'],
            author: ['required'],
            genre: ['required'],
            isbn: ['required', 'isbn'],
            quantity: ['required', { type: 'min', arg: 0 }]
        }, (data) => {
            this.editBook(data);
        });

        // Issue Book (Librarian Action)
        const issueForm = document.getElementById('form-issue-book');
        FormValidator.setup(issueForm, {
            memberId: ['required'],
            dueDate: ['required']
        }, (data) => {
            this.issueBook(data.memberId, data.dueDate);
        });

        // Pay Fine
        const payFineForm = document.getElementById('form-pay-fine');
        FormValidator.setup(payFineForm, {
            paymentAmount: ['required', { type: 'min', arg: 0.01 }]
        }, (data) => {
            this.payFine(parseFloat(data.paymentAmount));
        });
    }, },

    // Book Catalog Operations
    addBook(data) {
        const books = DB.getBooks();
        
        // Check for duplicate ISBN
        if (books.some(b => b.isbn === data.isbn)) {
            Toasts.error('A book with this ISBN already exists.');
            return;
        }

        const newBook = {
            id: DB.generateId('B', books),
            title: data.title,
            author: data.author,
            genre: data.genre,
            isbn: data.isbn,
            quantity: parseInt(data.quantity),
            available: parseInt(data.quantity),
            coverUrl: data.coverUrl || '',
            description: data.description || '',
            addedDate: new Date(DB.getSettings().simulatedToday).toISOString()
        };

        books.push(newBook);
        DB.saveBooks(books);
        
        UI.closeModal('modal-add-book');
        UI.renderCatalog();
        UI.renderDashboard();
        Toasts.success(`Book "${data.title}" added to catalog.`);
    },

    editBookOpen(id) {
        this.selectedBookId = id;
        const book = DB.getBooks().find(b => b.id === id);
        
        if (book) {
            const form = document.getElementById('form-edit-book');
            form.querySelector('[name="title"]').value = book.title;
            form.querySelector('[name="author"]').value = book.author;
            form.querySelector('[name="genre"]').value = book.genre;
            form.querySelector('[name="isbn"]').value = book.isbn;
            form.querySelector('[name="quantity"]').value = book.quantity;
            form.querySelector('[name="coverUrl"]').value = book.coverUrl;
            form.querySelector('[name="description"]').value = book.description;

            // Render Preview
            const previewImg = form.querySelector('.cover-preview-img');
            const placeholderDiv = form.querySelector('.cover-placeholder');
            if (book.coverUrl) {
                previewImg.src = book.coverUrl;
                previewImg.classList.remove('hidden');
                placeholderDiv.classList.add('hidden');
            } else {
                previewImg.src = '';
                previewImg.classList.add('hidden');
                placeholderDiv.classList.remove('hidden');
            }

            UI.openModal('modal-edit-book');
        }
    },

    editBook(data) {
        const books = DB.getBooks();
        const bookIndex = books.findIndex(b => b.id === this.selectedBookId);
        
        if (bookIndex > -1) {
            const book = books[bookIndex];
            
            // Recalculate availability based on quantity change
            const loans = DB.getLoans().filter(l => l.bookId === book.id && l.status === 'issued');
            const newQty = parseInt(data.quantity);
            
            if (newQty < loans.length) {
                Toasts.error(`Quantity cannot be lower than the number of active issues (${loans.length}).`);
                return;
            }

            book.title = data.title;
            book.author = data.author;
            book.genre = data.genre;
            book.isbn = data.isbn;
            book.quantity = newQty;
            book.coverUrl = data.coverUrl || '';
            book.description = data.description || '';
            book.available = newQty - loans.length;

            DB.saveBooks(books);
            
            UI.closeModal('modal-edit-book');
            UI.renderCatalog();
            UI.renderDashboard();
            Toasts.success(`Book "${data.title}" updated.`);
        }
    },

    deleteBook(id) {
        const loans = DB.getLoans();
        const isIssued = loans.some(l => l.bookId === id && l.status === 'issued');

        if (isIssued) {
            Toasts.error('Cannot delete book with active issued loans. Return the copies first.');
            return;
        }

        if (confirm('Are you sure you want to delete this book from the catalog?')) {
            let books = DB.getBooks();
            const book = books.find(b => b.id === id);
            books = books.filter(b => b.id !== id);
            DB.saveBooks(books);
            
            // Clean related reservations
            let reservations = DB.getReservations();
            reservations = reservations.filter(r => r.bookId !== id);
            DB.saveReservations(reservations);

            UI.renderCatalog();
            UI.renderDashboard();
            Toasts.success(`Book "${book.title}" deleted.`);
        }
    },

    // Transaction & Issuing Actions
    issueBookOpen(id) {
        this.selectedBookId = id;
        const book = DB.getBooks().find(b => b.id === id);
        
        if (book) {
            // Fill Book text label
            document.getElementById('issue-book-title-label').textContent = book.title;
            document.getElementById('issue-book-isbn-label').textContent = book.isbn;

            // Load registered active members into option select list
            const select = document.getElementById('issue-member-select');
            select.innerHTML = '<option value="">-- Choose Member --</option>';
            
            const members = DB.getMembers().filter(m => m.role === 'member' && m.status === 'active');
            members.forEach(member => {
                select.innerHTML += `<option value="${member.id}">${member.name} (@${member.username})</option>`;
            });

            // Set default return date (14 days from simulated today)
            const settings = DB.getSettings();
            const date = new Date(settings.simulatedToday);
            date.setDate(date.getDate() + settings.loanPeriodDays);
            
            // Convert to YYYY-MM-DD
            const formattedDate = date.toISOString().substring(0, 10);
            document.getElementById('issue-due-date-input').value = formattedDate;

            UI.openModal('modal-issue-book');
        }
    },

    issueBook(memberId, dueDateString) {
        const books = DB.getBooks();
        const book = books.find(b => b.id === this.selectedBookId);
        const members = DB.getMembers();
        const member = members.find(m => m.id === memberId);

        if (!book || !member) return;

        if (book.available <= 0) {
            Toasts.error('This book is out of stock.');
            return;
        }

        const loans = DB.getLoans();
        const newLoan = {
            id: DB.generateId('L', loans),
            memberId: member.id,
            memberName: member.name,
            bookId: book.id,
            bookTitle: book.title,
            issueDate: new Date(DB.getSettings().simulatedToday).toISOString(),
            dueDate: new Date(dueDateString).toISOString(),
            returnDate: null,
            fineAmount: 0.00,
            status: 'issued'
        };

        loans.push(newLoan);
        DB.saveLoans(loans);
        DB.updateBookAvailability(book.id);

        UI.closeModal('modal-issue-book');
        
        // Log Simulated email loan notice
        const dueDateFormatted = new Date(dueDateString).toLocaleDateString();
        EmailSimulator.sendLoanConfirmation(member, book, dueDateFormatted);
        
        UI.switchTab('loans');
        Toasts.success(`Book issued to ${member.name} successfully.`);
    },

    returnBook(loanId) {
        const loans = DB.getLoans();
        const loan = loans.find(l => l.id === loanId);
        
        if (loan && loan.status === 'issued') {
            const todayStr = DB.getSettings().simulatedToday;
            loan.returnDate = new Date(todayStr).toISOString();
            loan.status = 'returned';
            
            DB.saveLoans(loans);
            DB.updateBookAvailability(loan.bookId);
            
            const member = DB.getMembers().find(m => m.id === loan.memberId);
            const book = DB.getBooks().find(b => b.id === loan.bookId);

            // Log Simulated Email
            EmailSimulator.sendReturnReceipt(member, book, loan.fineAmount);

            // Handle Book Holds/Reservations Auto allocation
            this.handleAutoReservations(loan.bookId);

            UI.renderLoans();
            UI.renderDashboard();
            
            if (loan.fineAmount > 0) {
                Toasts.warning(`Book returned. Outstanding fine of $${loan.fineAmount.toFixed(2)} remains.`);
            } else {
                Toasts.success('Book returned successfully.');
            }
        }
    },

    // Member Personal Actions
    memberBorrowBook(bookId) {
        const user = DB.getCurrentUser();
        if (!user) return;

        // Auto-loan issue for members in self-service mode
        const books = DB.getBooks();
        const book = books.find(b => b.id === bookId);

        if (book && book.available > 0) {
            const settings = DB.getSettings();
            const date = new Date(settings.simulatedToday);
            date.setDate(date.getDate() + settings.loanPeriodDays);

            const loans = DB.getLoans();
            const newLoan = {
                id: DB.generateId('L', loans),
                memberId: user.id,
                memberName: user.name,
                bookId: book.id,
                bookTitle: book.title,
                issueDate: new Date(settings.simulatedToday).toISOString(),
                dueDate: date.toISOString(),
                returnDate: null,
                fineAmount: 0.00,
                status: 'issued'
            };

            loans.push(newLoan);
            DB.saveLoans(loans);
            DB.updateBookAvailability(book.id);

            EmailSimulator.sendLoanConfirmation(user, book, date.toLocaleDateString());
            
            UI.renderCatalog();
            UI.renderDashboard();
            Toasts.success(`Borrowed "${book.title}". View due date in Transaction tab.`);
        }
    },

    memberReserveBook(bookId) {
        const user = DB.getCurrentUser();
        if (!user) return;

        const reservations = DB.getReservations();
        
        // Avoid duplicate reservation for same book
        if (reservations.some(r => r.bookId === bookId && r.memberId === user.id && r.status === 'pending')) {
            Toasts.warning('You have already reserved this book.');
            return;
        }

        const book = DB.getBooks().find(b => b.id === bookId);
        if (book) {
            const newRes = {
                id: DB.generateId('R', reservations),
                memberId: user.id,
                memberName: user.name,
                bookId: bookId,
                bookTitle: book.title,
                requestDate: new Date(DB.getSettings().simulatedToday).toISOString(),
                status: 'pending'
            };

            reservations.push(newRes);
            DB.saveReservations(reservations);
            
            UI.renderCatalog();
            UI.renderDashboard();
            Toasts.success(`Book "${book.title}" successfully reserved.`);
        }
    },

    cancelReservation(resId) {
        const reservations = DB.getReservations();
        const resIndex = reservations.findIndex(r => r.id === resId);

        if (resIndex > -1) {
            const res = reservations[resIndex];
            res.status = 'cancelled';
            DB.saveReservations(reservations);
            
            UI.renderReservations();
            UI.renderCatalog();
            UI.renderDashboard();
            Toasts.info('Reservation hold cancelled.');
        }
    },

    // When a book is returned, check if there are pending reservations
    handleAutoReservations(bookId) {
        const reservations = DB.getReservations();
        const pending = reservations.find(r => r.bookId === bookId && r.status === 'pending');
        
        if (pending) {
            pending.status = 'ready';
            DB.saveReservations(reservations);
            
            const member = DB.getMembers().find(m => m.id === pending.memberId);
            const book = DB.getBooks().find(b => b.id === bookId);
            
            if (member && book) {
                // Send simulated email alert
                EmailSimulator.sendReservationReady(member, book);
            }
        }
    },

    issueReservedBook(resId) {
        const reservations = DB.getReservations();
        const res = reservations.find(r => r.id === resId);

        if (res && res.status === 'ready') {
            const books = DB.getBooks();
            const book = books.find(b => b.id === res.bookId);
            
            if (book && book.available > 0) {
                // Change reservation status to completed
                res.status = 'completed';
                DB.saveReservations(reservations);
                
                // Issue book
                const settings = DB.getSettings();
                const date = new Date(settings.simulatedToday);
                date.setDate(date.getDate() + settings.loanPeriodDays);

                const loans = DB.getLoans();
                const newLoan = {
                    id: DB.generateId('L', loans),
                    memberId: res.memberId,
                    memberName: res.memberName,
                    bookId: res.bookId,
                    bookTitle: res.bookTitle,
                    issueDate: new Date(settings.simulatedToday).toISOString(),
                    dueDate: date.toISOString(),
                    returnDate: null,
                    fineAmount: 0.00,
                    status: 'issued'
                };

                loans.push(newLoan);
                DB.saveLoans(loans);
                DB.updateBookAvailability(book.id);

                const member = DB.getMembers().find(m => m.id === res.memberId);
                EmailSimulator.sendLoanConfirmation(member, book, date.toLocaleDateString());

                UI.renderReservations();
                UI.renderLoans();
                Toasts.success(`Reserved book issued to ${res.memberName} successfully.`);
            } else {
                Toasts.error('This book is not currently available in stock.');
            }
        }
    },

    // Fine Payments
    payFineOpen(loanId) {
        this.selectedLoanId = loanId;
        const loan = DB.getLoans().find(l => l.id === loanId);
        
        if (loan) {
            document.getElementById('fine-book-title').textContent = loan.bookTitle;
            document.getElementById('fine-total-amount').textContent = `$${loan.fineAmount.toFixed(2)}`;
            
            // Autofill payment input with fine amount
            document.getElementById('fine-payment-input').value = loan.fineAmount.toFixed(2);
            UI.openModal('modal-pay-fine');
        }
    },

    payFine(paymentAmount) {
        const loans = DB.getLoans();
        const loan = loans.find(l => l.id === this.selectedLoanId);
        
        if (loan && loan.fineAmount > 0) {
            if (paymentAmount > loan.fineAmount) {
                Toasts.error(`Payment amount cannot exceed the total fine ($${loan.fineAmount.toFixed(2)}).`);
                return;
            }
            
            loan.fineAmount = parseFloat((loan.fineAmount - paymentAmount).toFixed(2));
            DB.saveLoans(loans);
            
            UI.closeModal('modal-pay-fine');
            UI.renderLoans();
            UI.renderDashboard();
            
            if (loan.fineAmount === 0) {
                Toasts.success('Overdue fine fully paid and cleared!');
            } else {
                Toasts.success(`Payment of $${paymentAmount.toFixed(2)} received. Remaining fine: $${loan.fineAmount.toFixed(2)}.`);
            }
        }
    },

    // Inbox Listeners
    listenToSimulatedEmails() {
        window.addEventListener('email-simulated', (e) => {
            // Re-render inbox drawer
            UI.renderEmailSimulator();
        });
    },

    // 1. Tagline Text Carousel Rotator (fade out/in transition matching css)
    rotateTagline() {
        const taglineEl = document.getElementById('brand-tagline');
        if (!taglineEl) return;
        const taglines = [
            '"Where knowledge meets innovation."',
            '"Empowering minds, one book at a time."',
            '"Your portal to infinite possibilities."',
            '"Explore, discover, and grow with us."'
        ];
        let currentIndex = 0;
        
        setInterval(() => {
            taglineEl.style.opacity = 0;
            setTimeout(() => {
                currentIndex = (currentIndex + 1) % taglines.length;
                taglineEl.textContent = taglines[currentIndex];
                taglineEl.style.opacity = 1;
            }, 500);
        }, 4000);
    },

    // 2. Setup focus-shifting behavior for 2FA digit inputs
    setupOTPBehavior() {
        const wrapper = document.querySelector('.otp-inputs-wrapper');
        if (!wrapper) return;
        const inputs = wrapper.querySelectorAll('.otp-digit-input');
        const combinedValue = document.getElementById('otp-combined-value');
        
        inputs.forEach((input, index) => {
            input.addEventListener('input', (e) => {
                input.value = input.value.replace(/[^0-9]/g, '');
                
                if (input.value && index < inputs.length - 1) {
                    inputs[index + 1].focus();
                }
                
                let otp = '';
                inputs.forEach(inp => otp += inp.value);
                if (combinedValue) combinedValue.value = otp;
            });

            input.addEventListener('keydown', (e) => {
                if (e.key === 'Backspace' && !input.value && index > 0) {
                    inputs[index - 1].focus();
                }
            });
        });

        const form2fa = document.getElementById('form-admin-2fa');
        if (form2fa) {
            form2fa.addEventListener('submit', (e) => {
                e.preventDefault();
                this.verify2FA();
            });
        }
    },

    // 3. Verify Admin 2FA verification code
    verify2FA() {
        if (!this.tempAdminLogin) {
            Toasts.error('No pending login session found. Please start over.');
            UI.closeModal('modal-admin-2fa');
            return;
        }

        const combinedValue = document.getElementById('otp-combined-value')?.value || '';
        const { user, code, rememberMe } = this.tempAdminLogin;

        if (combinedValue === code) {
            if (rememberMe) {
                localStorage.setItem('lms_remember_session', JSON.stringify({ email: user.email, role: user.role }));
            } else {
                localStorage.removeItem('lms_remember_session');
            }
            
            DB.setCurrentUser(user);
            this.setupAuth();
            Toasts.success(`Welcome back, ${user.name}!`);
            UI.closeModal('modal-admin-2fa');
            this.tempAdminLogin = null;
        } else {
            Toasts.error('Invalid 2FA verification code. Please check simulated alerts inbox.');
            // Clear inputs
            const inputs = document.querySelectorAll('.otp-digit-input');
            inputs.forEach(inp => inp.value = '');
            const combined = document.getElementById('otp-combined-value');
            if (combined) combined.value = '';
            if (inputs[0]) inputs[0].focus();
        }
    },

    // 4. Spinner logic for form validation loading states
    showSubmitSpinner(form, callback) {
        const submitBtn = form.querySelector('button[type="submit"]');
        if (!submitBtn) {
            callback();
            return;
        }
        
        const originalContent = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.classList.add('btn-loading');
        submitBtn.innerHTML = '<span class="btn-spinner"></span> Loading...';
        
        setTimeout(() => {
            submitBtn.disabled = false;
            submitBtn.classList.remove('btn-loading');
            submitBtn.innerHTML = originalContent;
            callback();
        }, 1000);
    },

    // 5. Basic input sanitizer
    sanitizeInput(value) {
        if (typeof value !== 'string') return value;
        return value.replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, '')
                    .replace(/<[^>]*>/g, '');
    },

    // 6. Get lockout attempts information
    getLockoutInfo(email) {
        const attemptsStr = localStorage.getItem('lms_failed_attempts');
        if (!attemptsStr) return null;
        try {
            const attempts = JSON.parse(attemptsStr);
            return attempts[email.toLowerCase()] || null;
        } catch (e) {
            return null;
        }
    },

    // 7. Store lockout attempts information
    setLockoutInfo(email, info) {
        let attempts = {};
        const attemptsStr = localStorage.getItem('lms_failed_attempts');
        if (attemptsStr) {
            try {
                attempts = JSON.parse(attemptsStr);
            } catch (e) {}
        }
        attempts[email.toLowerCase()] = info;
        localStorage.setItem('lms_failed_attempts', JSON.stringify(attempts));
    },

    // 8. Clear lockout attempts information
    clearLockoutInfo(email) {
        const attemptsStr = localStorage.getItem('lms_failed_attempts');
        if (!attemptsStr) return;
        try {
            const attempts = JSON.parse(attemptsStr);
            delete attempts[email.toLowerCase()];
            localStorage.setItem('lms_failed_attempts', JSON.stringify(attempts));
        } catch (e) {}
    },

    // 9. Register a failed login attempt
    registerFailedAttempt(email) {
        let lockout = this.getLockoutInfo(email) || { count: 0, lockedUntil: 0 };
        lockout.count += 1;
        if (lockout.count >= 3) {
            lockout.lockedUntil = Date.now() + 30000;
            this.setLockoutInfo(email, lockout);
            this.showLockoutBanner(email, lockout.lockedUntil);
            Toasts.error('Too many failed attempts. Account locked for 30s.');
        } else {
            this.setLockoutInfo(email, lockout);
            Toasts.error(`Invalid credentials. Attempt ${lockout.count} of 3.`);
        }
    },

    // 10. Display dynamic brute force countdown banner
    showLockoutBanner(email, lockedUntil) {
        const activeCard = document.querySelector('.auth-card.active');
        if (!activeCard) return;
        const form = activeCard.querySelector('form');
        if (!form) return;
        
        let banner = form.querySelector('.lockout-alert');
        if (!banner) {
            banner = document.createElement('div');
            banner.className = 'lockout-alert';
            form.insertBefore(banner, form.firstChild);
        }
        
        const updateBanner = () => {
            const remaining = Math.ceil((lockedUntil - Date.now()) / 1000);
            if (remaining <= 0) {
                banner.remove();
                clearInterval(banner.intervalId);
            } else {
                banner.innerHTML = `
                    <span>⚠️ Too many failed attempts. Try again in ${remaining}s</span>
                `;
            }
        };
        
        if (banner.intervalId) clearInterval(banner.intervalId);
        updateBanner();
        banner.intervalId = setInterval(updateBanner, 1000);
    }
}
};

// Start application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});

window.App = App;
