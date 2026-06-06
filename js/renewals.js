/* js/renewals.js */

(() => {
  /**
   * Extends the due date of a loan by the library's loan period.
   * @param {string} loanId - ID of the loan to renew.
   */
  function renewLoan(loanId) {
    const loan = DB.getLoans().find(l => l.id === loanId);
    if (!loan) {
      Toasts.error('Loan not found.');
      return;
    }
    if (loan.status !== 'issued') {
      Toasts.warning('Only active loans can be renewed.');
      return;
    }
    const settings = DB.getSettings();
    const newDue = new Date(loan.dueDate);
    newDue.setDate(newDue.getDate() + settings.loanPeriodDays);
    loan.dueDate = newDue.toISOString();
    // Increment member's renewals count
    const member = DB.getMembers().find(m => m.id === loan.memberId);
    if (member) {
      member.renewalsCount = (member.renewalsCount || 0) + 1;
      DB.saveMembers(DB.getMembers());
    }
    DB.saveLoans(DB.getLoans());
    Toasts.success('Loan renewed successfully. New due date: ' + newDue.toLocaleDateString());
    // Refresh UI loan table if needed
    if (window.UI && UI.renderLoans) {
      UI.renderLoans();
    }
  }

  // Expose to global scope for UI buttons
  window.Renewals = { renewLoan };
})();
