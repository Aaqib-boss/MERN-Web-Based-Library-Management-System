// src/utils/libraryStorage.js

/**
 * Utility functions for managing library data stored in localStorage.
 * Keys used:
 *  - "book_reservations": [] array of reservation objects
 *  - "book_loans": [] array of loan objects
 *  - "book_fines": [] array of fine objects
 *  - "return_requests": [] array of return request objects
 */

export const STORAGE_KEYS = {
  RESERVATIONS: 'book_reservations',
  LOANS: 'book_loans',
  FINES: 'book_fines',
  RETURNS: 'return_requests'
};

// Generic safe JSON parse
function safeParse(item) {
  try {
    return JSON.parse(item) || [];
  } catch {
    return [];
  }
}

// Reservations
export const getReservations = () => safeParse(localStorage.getItem(STORAGE_KEYS.RESERVATIONS));
export const setReservations = (list) => localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(list));

export const addReservation = (reservation) => {
  const list = getReservations();
  list.push(reservation);
  setReservations(list);
};

export const updateReservationStatus = (id, status) => {
  const list = getReservations();
  const updated = list.map(r => (r.id === id ? { ...r, status, processedAt: new Date().toISOString() } : r));
  setReservations(updated);
  return updated;
};

// Loans
export const getLoans = () => safeParse(localStorage.getItem(STORAGE_KEYS.LOANS));
export const setLoans = (list) => localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(list));
export const addLoan = (loan) => {
  const list = getLoans();
  list.push(loan);
  setLoans(list);
};
export const updateLoan = (id, updates) => {
  const list = getLoans();
  const updated = list.map(l => (l.id === id ? { ...l, ...updates } : l));
  setLoans(updated);
  return updated;
};

// Fines
export const getFines = () => safeParse(localStorage.getItem(STORAGE_KEYS.FINES));
export const setFines = (list) => localStorage.setItem(STORAGE_KEYS.FINES, JSON.stringify(list));
export const addFine = (fine) => {
  const list = getFines();
  list.push(fine);
  setFines(list);
};
export const markFinePaid = (id) => {
  const list = getFines();
  const updated = list.map(f => (f.id === id ? { ...f, paid: true, paidAt: new Date().toISOString() } : f));
  setFines(updated);
  return updated;
};

// Return Requests
export const getReturnRequests = () => safeParse(localStorage.getItem(STORAGE_KEYS.RETURNS));
export const setReturnRequests = (list) => localStorage.setItem(STORAGE_KEYS.RETURNS, JSON.stringify(list));
export const addReturnRequest = (req) => {
  const list = getReturnRequests();
  list.push(req);
  setReturnRequests(list);
};
export const updateReturnStatus = (id, status) => {
  const list = getReturnRequests();
  const updated = list.map(r => (r.id === id ? { ...r, status, processedAt: new Date().toISOString() } : r));
  setReturnRequests(updated);
  return updated;
};

// Helper to calculate late fee (perDayRate in dollars)
export const calculateLateFee = (dueDateStr, returnDateStr, perDayRate = 0.5) => {
  const due = new Date(dueDateStr);
  const ret = new Date(returnDateStr);
  const diffDays = Math.max(0, Math.ceil((ret - due) / (1000 * 60 * 60 * 24)));
  return diffDays * perDayRate;
};
