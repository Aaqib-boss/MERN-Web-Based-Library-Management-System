/* Notifications and Email Simulation System */

const Toasts = {
    container: null,

    init() {
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = 'toast-container';
            this.container.className = 'toast-container';
            document.body.appendChild(this.container);
        }
    },

    show(message, type = 'success', duration = 3000) {
        this.init();

        // Limit the number of concurrently visible toasts to 3
        while (this.container.children.length >= 3) {
            this.container.children[0].remove();
        }

        const toast = document.createElement('div');
        toast.className = `toast toast-${type} show`;
        
        // Define icons for different types
        let icon = '✓';
        if (type === 'error') icon = '✕';
        if (type === 'warning') icon = '⚠';
        if (type === 'info') icon = 'ℹ';

        toast.innerHTML = `
            <div class="toast-icon">${icon}</div>
            <div class="toast-content">${message}</div>
            <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
        `;

        this.container.appendChild(toast);

        // Slide out and remove
        setTimeout(() => {
            toast.classList.remove('show');
            // Wait for transition to complete, then remove from DOM
            setTimeout(() => {
                toast.remove();
            }, 400);
        }, duration);
    },

    success(message) {
        this.show(message, 'success');
    },

    error(message) {
        this.show(message, 'error');
    },

    warning(message) {
        this.show(message, 'warning');
    },

    info(message) {
        this.show(message, 'info');
    }
};

const EmailSimulator = {
    /**
     * Sends an email notification (mocked/logged to Simulated Inbox).
     * @param {string} recipientEmail 
     * @param {string} recipientName 
     * @param {string} subject 
     * @param {string} body 
     * @param {string} type - 'welcome', 'overdue', 'loan', 'return', 'reservation'
     */
    send(recipientEmail, recipientName, subject, body, type = 'info') {
        DB.logSimulatedEmail(recipientEmail, recipientName, subject, body, type);
        
        // Show a little toast notice about the email being sent
        Toasts.info(`Simulated email sent to ${recipientEmail}`);
    },

    sendWelcome(member) {
        const subject = `Welcome to Apex Library, ${member.name}!`;
        const body = `Dear ${member.name},\n\nThank you for registering at Apex Library.\n\nYour account details:\nUsername: ${member.username}\nRole: Member\nStatus: Active\n\nYou can now browse books, check availability, and place book reservations online.\n\nBest regards,\nThe Apex Library Team`;
        this.send(member.email, member.name, subject, body, 'welcome');
    },

    sendLoanConfirmation(member, book, dueDateString) {
        const subject = `Book Issued: ${book.title}`;
        const body = `Dear ${member.name},\n\nThis is to confirm that the book "${book.title}" (ISBN: ${book.isbn}) has been issued to you.\n\nDue Date: ${dueDateString}\n\nPlease make sure to return the book on or before the due date to avoid overdue fines ($0.50/day).\n\nBest regards,\nThe Apex Library Team`;
        this.send(member.email, member.name, subject, body, 'loan');
    },

    sendReturnReceipt(member, book, finePaid = 0) {
        const subject = `Book Returned: ${book.title}`;
        let body = `Dear ${member.name},\n\nWe have successfully received the returned book "${book.title}" (ISBN: ${book.isbn}).\n\n`;
        if (finePaid > 0) {
            body += `Overdue fine of $${finePaid.toFixed(2)} was cleared during return.\n\n`;
        }
        body += `Thank you for your timely return!\n\nBest regards,\nThe Apex Library Team`;
        this.send(member.email, member.name, subject, body, 'return');
    },

    sendOverdueNotice(member, book, fineAmount) {
        const subject = `URGENT: Overdue Book Notice - ${book.title}`;
        const body = `Dear ${member.name},\n\nOur records show that the book "${book.title}" is currently overdue.\n\nAccumulated Fine: $${fineAmount.toFixed(2)}\nFine Rate: $0.50 / day\n\nPlease return this book to the library immediately to halt further fine accumulation.\n\nBest regards,\nThe Apex Library Team`;
        this.send(member.email, member.name, subject, body, 'overdue');
    },

    sendReservationReady(member, book) {
        const subject = `Reserved Book Available: ${book.title}`;
        const body = `Dear ${member.name},\n\nGood news! The book "${book.title}" that you reserved is now available and has been placed on hold for you at the front desk.\n\nWe will hold this book for you for 3 days. Please visit the library to issue it.\n\nBest regards,\nThe Apex Library Team`;
        this.send(member.email, member.name, subject, body, 'reservation');
    }
};

window.Toasts = Toasts;
window.EmailSimulator = EmailSimulator;
