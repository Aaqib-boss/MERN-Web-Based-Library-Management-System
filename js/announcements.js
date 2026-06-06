// Announcements Module
// Provides functions to manage announcements stored in localStorage
// Announcements are stored in the 'lms_announcements' collection

const Announcements = {
  // Load announcements from DB
  getAll() {
    return DB.getAnnouncements();
  },

  // Save announcements array
  saveAll(list) {
    DB.saveAnnouncements(list);
  },

  // Add a new announcement (admin only)
  add(title, content, type = 'info') {
    const announcements = this.getAll();
    const id = DB.generateId('AN', announcements);
    const newAnn = {
      id,
      title,
      content,
      type, // e.g., 'info', 'warning', 'success', 'error'
      timestamp: new Date().toISOString(),
      read: false,
    };
    announcements.unshift(newAnn); // newest first
    this.saveAll(announcements);
    // Dispatch custom event for UI to react
    const event = new CustomEvent('announcement-added', { detail: newAnn });
    window.dispatchEvent(event);
  },

  // Mark an announcement as read (member action)
  markAsRead(id) {
    const announcements = this.getAll();
    const idx = announcements.findIndex(a => a.id === id);
    if (idx !== -1) {
      announcements[idx].read = true;
      this.saveAll(announcements);
      const event = new CustomEvent('announcement-updated');
      window.dispatchEvent(event);
    }
  },

  // Remove (admin) – optional future feature
  remove(id) {
    let announcements = this.getAll();
    announcements = announcements.filter(a => a.id !== id);
    this.saveAll(announcements);
    const event = new CustomEvent('announcement-updated');
    window.dispatchEvent(event);
  },
};

// Export to global namespace for UI usage
window.Announcements = Announcements;
