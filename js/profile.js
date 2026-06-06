// js/profile.js
// User profile management: view/edit profile, avatar upload, change password flow

function initProfile() {
    // Load profile info when profile tab is opened
    loadProfile();
    // Avatar upload handling
    const avatarInput = document.getElementById('profile-avatar-input');
    if (avatarInput) {
        avatarInput.addEventListener('change', handleAvatarUpload);
    }
    // Save profile button
    const saveBtn = document.getElementById('btn-save-profile');
    if (saveBtn) {
        saveBtn.addEventListener('click', saveProfileUpdates);
    }
    // Change password button
    const changePwdBtn = document.getElementById('btn-change-password');
    if (changePwdBtn) {
        changePwdBtn.addEventListener('click', showChangePasswordModal);
    }
    // Print membership card button
    const printBtn = document.getElementById('btn-print-membership-card');
    if (printBtn) {
        printBtn.addEventListener('click', MembershipCard.print);
    }
    // Forgot password link
    const forgotPwdLink = document.getElementById('link-forgot-password');
    if (forgotPwdLink) {
        forgotPwdLink.addEventListener('click', () => {
            const email = prompt('Enter your email for password reset:');
            if (email) Auth.forgotPassword(email.trim());
        });
    }
}

function loadProfile() {
    const user = DB.getCurrentUser();
    if (!user) return;
    // Populate fields (assumes existence of inputs with these IDs)
    const fields = ['profile-name', 'profile-email', 'profile-phone', 'profile-address'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = user[id.replace('profile-', '')] || '';
    });
    // Avatar preview
    const avatarPreview = document.getElementById('profile-avatar-preview');
    if (avatarPreview) {
        if (user.avatar) {
            avatarPreview.src = user.avatar;
            avatarPreview.classList.remove('hidden');
        } else {
            avatarPreview.classList.add('hidden');
        }
    }
}

function saveProfileUpdates() {
    const user = DB.getCurrentUser();
    if (!user) return;
    const updates = {};
    const fields = ['profile-name', 'profile-email', 'profile-phone', 'profile-address'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) updates[id.replace('profile-', '')] = el.value.trim();
    });
    // Apply updates to DB
    const members = DB.getMembers();
    const member = members.find(m => m.id === user.id);
    if (member) {
        Object.assign(member, updates);
        DB.saveMembers(members);
        DB.setCurrentUser(member);
        Toasts.success('Profile updated successfully.');
    }
}

function handleAvatarUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        const dataUrl = e.target.result;
        // Save avatar to current user record
        const user = DB.getCurrentUser();
        if (!user) return;
        const members = DB.getMembers();
        const member = members.find(m => m.id === user.id);
        if (member) {
            member.avatar = dataUrl;
            DB.saveMembers(members);
            DB.setCurrentUser(member);
            const preview = document.getElementById('profile-avatar-preview');
            if (preview) {
                preview.src = dataUrl;
                preview.classList.remove('hidden');
            }
            Toasts.success('Avatar uploaded.');
        }
    };
    reader.readAsDataURL(file);
}

function showChangePasswordModal() {
    // Simple prompt flow – could be replaced by a proper modal UI later
    const oldPwd = prompt('Enter current password:');
    const newPwd = prompt('Enter new password:');
    const confirmPwd = prompt('Confirm new password:');
    if (oldPwd && newPwd && confirmPwd) {
        Auth.changePassword(oldPwd, newPwd, confirmPwd);
    }
}

// Expose globally
window.Profile = {
    init: initProfile,
    load: loadProfile
};
