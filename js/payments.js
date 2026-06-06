// js/payments.js
// Fine payment handling, receipt generation (jsPDF), and logging

function initPayments() {
  // Attach submit handler for fine payment form
  const fineForm = document.getElementById('form-pay-fine');
  if (fineForm) {
    fineForm.addEventListener('submit', handleFinePayment);
  }
}

function handleFinePayment(event) {
  event.preventDefault();
  const loanId = fineForm.dataset.loanId; // expect loanId set when opening modal
  const amountInput = document.getElementById('fine-payment-input');
  const amount = parseFloat(amountInput.value);
  if (isNaN(amount) || amount <= 0) {
    Toasts.error('Enter a valid payment amount.');
    return;
  }
  const loan = DB.getLoans().find(l => l.id === loanId);
  if (!loan) {
    Toasts.error('Loan not found.');
    return;
  }
  const member = DB.getCurrentUser();
  if (!member) {
    Toasts.error('User not logged in.');
    return;
  }
  // Record payment
  const receiptUrl = generateFineReceiptPDF(member, loan, amount);
  DB.logFinePayment(member.id, amount, receiptUrl);
  // Clear fine amount on loan
  loan.fineAmount = 0;
  DB.saveLoans(DB.getLoans());
  // Close modal and refresh UI
  UI.closeModal('modal-pay-fine');
  Toasts.success('Fine paid successfully. Receipt downloaded.');
  // Refresh loan table
  UI.renderLoans();
}

function generateFineReceiptPDF(member, loan, amount) {
  // Using jsPDF from CDN
  const doc = new jspdf.jsPDF();
  doc.setFontSize(16);
  doc.text('Apex Library - Fine Payment Receipt', 20, 20);
  doc.setFontSize(12);
  doc.text(`Member: ${member.name}`, 20, 30);
  doc.text(`Email: ${member.email}`, 20, 38);
  doc.text(`Book: ${loan.bookTitle}`, 20, 46);
  doc.text(`Loan ID: ${loan.id}`, 20, 54);
  doc.text(`Payment Amount: $${amount.toFixed(2)}`, 20, 62);
  doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 70);
  // Save PDF and return data URL
  const pdfData = doc.output('dataurlstring');
  // Trigger download (optional)
  const link = document.createElement('a');
  link.href = pdfData;
  link.download = `FineReceipt_${loan.id}_${Date.now()}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return pdfData;
}

// Expose globally
window.Payments = { init: initPayments };
