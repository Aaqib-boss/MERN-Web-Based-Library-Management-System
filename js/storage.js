/* LocalStorage Database Layer for Library Management System */

const STORAGE_KEYS = {
    BOOKS: 'lms_books',
    MEMBERS: 'lms_members',
    LOANS: 'lms_loans',
    RESERVATIONS: 'lms_reservations',
    EMAILS: 'lms_emails',
    CURRENT_USER: 'lms_current_user',
    SYSTEM_SETTINGS: 'lms_settings'
};

// Seed Data
const DEFAULT_BOOKS = [
    {
        id: 'B001',
        title: 'Clean Code',
        author: 'Robert C. Martin',
        genre: 'Technology',
        isbn: '9780132350884',
        quantity: 3,
        available: 2,
        addedDate: '2026-01-10T10:00:00.000Z',
        description: 'Even bad code can function. But if code isn\'t clean, it can bring a development organization to its knees. Every year, countless hours and significant resources are lost because of poorly written code. But it doesn\'t have to be that way.'
    },
    {
        id: 'B002',
        title: 'The Hobbit',
        author: 'J.R.R. Tolkien',
        genre: 'Fantasy',
        isbn: '9780261102217',
        quantity: 5,
        available: 4,
        addedDate: '2026-01-15T14:30:00.000Z',
        description: 'Bilbo Baggins is a hobbit who enjoys a comfortable, unambitious life, rarely traveling any farther than his pantry or cellar. But his contentment is disturbed when the wizard Gandalf and a company of dwarves arrive on his doorstep.'
    },
    {
        id: 'B003',
        title: 'Design Patterns',
        author: 'Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides',
        genre: 'Technology',
        isbn: '9780201633610',
        quantity: 2,
        available: 2,
        addedDate: '2026-02-01T09:15:00.000Z',
        description: 'Capturing a wealth of experience and conveying the lessons in an understandable and usable form, readers will find a set of design patterns that help design more flexible, elegant, and ultimately reusable software.'
    },
    {
        id: 'B004',
        title: '1984',
        author: 'George Orwell',
        genre: 'Fiction',
        isbn: '9780451524935',
        quantity: 4,
        available: 4,
        addedDate: '2026-02-12T11:00:00.000Z',
        description: 'Winston Smith reins in his rebellion against the Party, which demands absolute obedience and controls him through the All-Seeing eye of Big Brother, but his feelings for Julia and a desire for escape lead him into dangerous territory.'
    },
    {
        id: 'B005',
        title: 'A Brief History of Time',
        author: 'Stephen Hawking',
        genre: 'Science',
        isbn: '9780553380163',
        quantity: 2,
        available: 1,
        addedDate: '2026-03-01T16:00:00.000Z',
        description: 'A landmark volume in science writing by one of the great minds of our time, Stephen Hawking\'s book explores the secrets of the universe, from the big bang to black holes.'
    },
    {
        id: 'B006',
        title: 'Educated',
        author: 'Tara Westover',
        genre: 'Biography',
        isbn: '9780399590504',
        quantity: 3,
        available: 3,
        addedDate: '2026-03-18T10:45:00.000Z',
        description: 'An unforgettable memoir about a young girl who, kept out of school, leaves her survivalist family and goes on to earn a PhD from Cambridge University.'
    },
    {
        id: 'B007',
        title: 'To Kill a Mockingbird',
        author: 'Harper Lee',
        genre: 'Fiction',
        isbn: '9780446310789',
        quantity: 4,
        available: 4,
        addedDate: '2026-04-05T13:20:00.000Z',
        description: 'Compassionate, dramatic, and deeply moving, To Kill A Mockingbird takes readers to the roots of human behavior - to innocence and experience, kindness and cruelty, love and hatred, humor and pathos.'
    },
    {
        id: 'B008',
        title: 'The Silent Patient',
        author: 'Alex Michaelides',
        genre: 'Thriller',
        isbn: '9781250301697',
        quantity: 3,
        available: 3,
        addedDate: '2026-04-20T15:10:00.000Z',
        description: 'Alicia Berenson\'s life is seemingly perfect. A famous painter married to an in-demand fashion photographer, she lives in a grand house with big windows overlooking a park in one of London\'s most desirable areas. One evening her husband Gabriel returns home late from a fashion shoot, and Alicia shoots him five times in the face, and then never speaks another word.'
    }
];

const DEFAULT_MEMBERS = [
    {
        id: 'M001',
        name: 'Library Admin',
        email: 'admin@library.com',
        username: 'librarian',
        password: 'admin123', // Admin username: librarian, password: admin123
        role: 'admin',
        registeredDate: '2025-12-01T08:00:00.000Z',
        status: 'active',
        avatar: '',
        phone: '',
        address: '',
        wishlist: [],
        readingHistory: [],
        reviews: [],
        renewalsCount: 0
    },
    {
        id: 'M002',
        name: 'John Doe',
        email: 'john.doe@email.com',
        username: 'john_doe',
        password: 'member123', // Member username: john_doe, password: member123
        role: 'member',
        registeredDate: '2026-01-05T12:00:00.000Z',
        status: 'active',
        avatar: '',
        phone: '',
        address: '',
        wishlist: [],
        readingHistory: [],
        reviews: [],
        renewalsCount: 0
    },
    {
        id: 'M003',
        name: 'Jane Smith',
        email: 'jane.smith@email.com',
        username: 'jane_smith',
        password: 'member123',
        role: 'member',
        registeredDate: '2026-02-14T09:30:00.000Z',
        status: 'active',
        avatar: '',
        phone: '',
        address: '',
        wishlist: [],
        readingHistory: [],
        reviews: [],
        renewalsCount: 0
    },
    {
        id: 'M004',
        name: 'Robert Lee',
        email: 'robert.lee@email.com',
        username: 'robert_lee',
        password: 'member123',
        role: 'member',
        registeredDate: '2026-03-22T15:40:00.000Z',
        status: 'active',
        avatar: '',
        phone: '',
        address: '',
        wishlist: [],
        readingHistory: [],
        reviews: [],
        renewalsCount: 0
    }
];

// Seed loans (calculating dates relative to today's simulated date 2026-05-25)
const DEFAULT_LOANS = [
    {
        id: 'L001',
        memberId: 'M002', // John Doe
        memberName: 'John Doe',
        bookId: 'B001', // Clean Code
        bookTitle: 'Clean Code',
        issueDate: '2026-05-05T10:00:00.000Z', // Issued 20 days ago
        dueDate: '2026-05-19T10:00:00.000Z',   // Due 14 days later (6 days overdue)
        returnDate: null,
        fineAmount: 3.00,                      // 6 days * $0.50
        status: 'issued'
    },
    {
        id: 'L002',
        memberId: 'M003', // Jane Smith
        memberName: 'Jane Smith',
        bookId: 'B002', // The Hobbit
        bookTitle: 'The Hobbit',
        issueDate: '2026-05-22T14:30:00.000Z', // Issued 3 days ago
        dueDate: '2026-06-05T14:30:00.000Z',   // Due in 11 days
        returnDate: null,
        fineAmount: 0.00,
        status: 'issued'
    },
    {
        id: 'L003',
        memberId: 'M002', // John Doe
        memberName: 'John Doe',
        bookId: 'B003', // Design Patterns (Returned on time)
        bookTitle: 'Design Patterns',
        issueDate: '2026-04-10T09:00:00.000Z',
        dueDate: '2026-04-24T09:00:00.000Z',
        returnDate: '2026-04-20T11:00:00.000Z', // Returned 4 days early
        fineAmount: 0.00,
        status: 'returned'
    },
    {
        id: 'L004',
        memberId: 'M002', // John Doe
        memberName: 'John Doe',
        bookId: 'B005', // A Brief History of Time
        bookTitle: 'A Brief History of Time',
        issueDate: '2026-05-10T16:00:00.000Z', // Issued 15 days ago
        dueDate: '2026-05-24T16:00:00.000Z',   // Due 1 day ago (1 day overdue)
        returnDate: null,
        fineAmount: 0.50,                      // 1 day overdue
        status: 'issued'
    }
];

const DEFAULT_RESERVATIONS = [
    {
        id: 'R001',
        memberId: 'M004', // Robert Lee
        memberName: 'Robert Lee',
        bookId: 'B001', // Clean Code
        bookTitle: 'Clean Code',
        requestDate: '2026-05-20T11:00:00.000Z',
        status: 'pending'
    }
];

const DEFAULT_EMAILS = [
    {
        id: 'E001',
        recipientEmail: 'john.doe@email.com',
        recipientName: 'John Doe',
        subject: 'Welcome to Apex Library!',
        body: 'Dear John Doe,\n\nWelcome to the Apex Library Management System. Your account is now active. Your username is john_doe.\n\nBest regards,\nThe Librarian',
        timestamp: '2026-01-05T12:05:00.000Z',
        type: 'welcome'
    },
    {
        id: 'E002',
        recipientEmail: 'john.doe@email.com',
        recipientName: 'John Doe',
        subject: 'URGENT: Overdue Book Notice - Clean Code',
        body: 'Dear John Doe,\n\nOur records show that "Clean Code" was due on 2026-05-19. It is now overdue, and fines are accumulating at $0.50 per day. Please return it as soon as possible.\n\nBest regards,\nThe Librarian',
        timestamp: '2026-05-20T08:00:00.000Z',
        type: 'overdue'
    }
];

const DEFAULT_SETTINGS = {
    finePerDay: 0.50,
    loanPeriodDays: 14,
    simulatedToday: '2026-05-25' // System date simulation for testing due dates
};

// New collections for professional features
const DEFAULT_ANNOUNCEMENTS = [];
const DEFAULT_RECENT_RETURNS = [];
const DEFAULT_FINE_PAYMENTS = [];

// Database Initializer
const DB = {
    init() {
        if (!localStorage.getItem(STORAGE_KEYS.BOOKS)) {
            localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(DEFAULT_BOOKS));
        }
        if (!localStorage.getItem(STORAGE_KEYS.MEMBERS)) {
            localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(DEFAULT_MEMBERS));
        }
        if (!localStorage.getItem(STORAGE_KEYS.LOANS)) {
            localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(DEFAULT_LOANS));
        }
        if (!localStorage.getItem(STORAGE_KEYS.RESERVATIONS)) {
            localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(DEFAULT_RESERVATIONS));
        }
        if (!localStorage.getItem(STORAGE_KEYS.EMAILS)) {
            localStorage.setItem(STORAGE_KEYS.EMAILS, JSON.stringify(DEFAULT_EMAILS));
        }
        if (!localStorage.getItem(STORAGE_KEYS.SYSTEM_SETTINGS)) {
            localStorage.setItem(STORAGE_KEYS.SYSTEM_SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
        }
        // Initialize new collections if absent
        if (!localStorage.getItem('lms_announcements')) {
            localStorage.setItem('lms_announcements', JSON.stringify(DEFAULT_ANNOUNCEMENTS));
        }
        if (!localStorage.getItem('lms_recent_returns')) {
            localStorage.setItem('lms_recent_returns', JSON.stringify(DEFAULT_RECENT_RETURNS));
        }
        if (!localStorage.getItem('lms_fine_payments')) {
            localStorage.setItem('lms_fine_payments', JSON.stringify(DEFAULT_FINE_PAYMENTS));
        }
        
        // Auto-recalculate active fines based on simulated current date on startup
        this.recalculateFines();
    },

    // Getters
    getBooks() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.BOOKS)) || [];
    },

    getMembers() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.MEMBERS)) || [];
    },

    getLoans() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.LOANS)) || [];
    },

    // New getters
    getAnnouncements() {
        return JSON.parse(localStorage.getItem('lms_announcements')) || [];
    },
    getRecentReturns() {
        return JSON.parse(localStorage.getItem('lms_recent_returns')) || [];
    },
    getFinePayments() {
        return JSON.parse(localStorage.getItem('lms_fine_payments')) || [];
    },

    getReservations() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.RESERVATIONS)) || [];
    },

    getEmails() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.EMAILS)) || [];
    },

    getSettings() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.SYSTEM_SETTINGS)) || DEFAULT_SETTINGS;
    },

    getCurrentUser() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER)) || null;
    },

    // Setters / Updates
    saveBooks(books) {
        localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(books));
    },

    saveMembers(members) {
        localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(members));
    },

    saveLoans(loans) {
        localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(loans));
    },

    saveReservations(reservations) {
        localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(reservations));
    },

    saveEmails(emails) {
        localStorage.setItem(STORAGE_KEYS.EMAILS, JSON.stringify(emails));
    },

    saveSettings(settings) {
        localStorage.setItem(STORAGE_KEYS.SYSTEM_SETTINGS, JSON.stringify(settings));
    },

    // New savers
    saveAnnouncements(announcements) {
        localStorage.setItem('lms_announcements', JSON.stringify(announcements));
    },
    saveRecentReturns(recentReturns) {
        localStorage.setItem('lms_recent_returns', JSON.stringify(recentReturns));
    },
    saveFinePayments(finePayments) {
        localStorage.setItem('lms_fine_payments', JSON.stringify(finePayments));
    },

    setCurrentUser(user) {
        if (user) {
            localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
        } else {
            localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
        }
    },

    // Fine recalculation logic based on Simulated Today Date
    recalculateFines() {
        const settings = this.getSettings();
        const loans = this.getLoans();
        const today = new Date(settings.simulatedToday);
        let updated = false;

        loans.forEach(loan => {
            if (loan.status === 'issued') {
                const dueDate = new Date(loan.dueDate);
                if (today > dueDate) {
                    const diffTime = today - dueDate;
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    const newFine = diffDays * settings.finePerDay;
                    if (loan.fineAmount !== newFine) {
                        loan.fineAmount = parseFloat(newFine.toFixed(2));
                        updated = true;
                    }
                } else if (loan.fineAmount > 0) {
                    loan.fineAmount = 0.00;
                    updated = true;
                }
            }
        });

        if (updated) {
            this.saveLoans(loans);
        }
    },

    // Helper functions to auto-update available book count when a loan status changes
    updateBookAvailability(bookId) {
        const books = this.getBooks();
        const loans = this.getLoans();
        const book = books.find(b => b.id === bookId);
        if (book) {
            const activeLoansCount = loans.filter(l => l.bookId === bookId && l.status === 'issued').length;
            book.available = Math.max(0, book.quantity - activeLoansCount);
            this.saveBooks(books);
        }
    },

    // Helper to generate IDs
    generateId(prefix, list) {
        if (list.length === 0) return `${prefix}001`;
        const ids = list.map(item => parseInt(item.id.replace(prefix, '')));
        const maxId = Math.max(...ids);
        return `${prefix}${String(maxId + 1).padStart(3, '0')}`;
    },

    // Email logging helper
    logSimulatedEmail(recipientEmail, recipientName, subject, body, type) {
        const emails = this.getEmails();
        const settings = this.getSettings();
        const newEmail = {
            id: this.generateId('E', emails),
            recipientEmail,
            recipientName,
            subject,
            body,
            timestamp: new Date(settings.simulatedToday).toISOString(),
            type
        };
        emails.unshift(newEmail); // add to top
        this.saveEmails(emails);
        
        // Dispatch email notification event so UI can display a badge or toast
        const event = new CustomEvent('email-simulated', { detail: newEmail });
        window.dispatchEvent(event);
    },

    // Utility to log fine payment receipt (PDF generation placeholder)
    logFinePayment(memberId, amount, receiptUrl) {
        const payments = this.getFinePayments();
        const newPayment = {
            id: this.generateId('FP', payments),
            memberId,
            amount: parseFloat(amount.toFixed(2)),
            receiptUrl,
            date: new Date(this.getSettings().simulatedToday).toISOString()
        };
        payments.unshift(newPayment);
        this.saveFinePayments(payments);
        // Optionally trigger a toast event
        const toastEvent = new CustomEvent('toast', { detail: { type: 'success', message: 'Fine payment recorded.' } });
        window.dispatchEvent(toastEvent);
    }
};

// Initialize on load
DB.init();
window.DB = DB;
