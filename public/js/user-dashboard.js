// User Dashboard JavaScript
const API_URL = 'http://localhost:3000/api';
let currentUser = null;

// Check authentication
function checkAuth() {
    const user = localStorage.getItem('user');
    if (!user) {
        window.location.href = '/';
        return null;
    }
    return JSON.parse(user);
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', () => {
    currentUser = checkAuth();
    if (currentUser) {
        if (currentUser.role === 'admin') {
            window.location.href = '/admin-dashboard';
            return;
        }
        loadUserProfile();
    }
});

// Load user profile
async function loadUserProfile() {
    try {
        const response = await fetch(`${API_URL}/user/${currentUser._id}`);
        const user = await response.json();
        
        if (response.ok) {
            currentUser = user;
            localStorage.setItem('user', JSON.stringify(user));
            updateProfileDisplay(user);
            updateEditForm(user);
        }
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

// Update profile display
function updateProfileDisplay(user) {
    // Header
    document.getElementById('userName').textContent = user.name;
    document.getElementById('userRole').textContent = user.role;
    document.getElementById('userRole').className = `role-badge ${user.role}`;
    
    // Avatar
    document.getElementById('avatarInitial').textContent = user.name.charAt(0).toUpperCase();
    
    // Profile card
    document.getElementById('profileName').textContent = user.name;
    document.getElementById('profileRole').textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);
    document.getElementById('profileEmail').textContent = user.email;
    document.getElementById('profileDepartment').textContent = user.department || '-';
    document.getElementById('profilePhone').textContent = user.phone || '-';
    document.getElementById('profileAddress').textContent = user.address || '-';
    
    // Role-specific IDs
    if (user.role === 'student') {
        document.getElementById('studentIdDisplay').style.display = 'block';
        document.getElementById('employeeIdDisplay').style.display = 'none';
        document.getElementById('profileStudentId').textContent = user.studentId || '-';
    } else {
        document.getElementById('studentIdDisplay').style.display = 'none';
        document.getElementById('employeeIdDisplay').style.display = 'block';
        document.getElementById('profileEmployeeId').textContent = user.employeeId || '-';
    }
    
    // Approval status
    const statusBadge = document.getElementById('approvalStatus');
    if (user.isApproved) {
        statusBadge.textContent = 'Approved';
        statusBadge.className = 'status-badge approved';
    } else {
        statusBadge.textContent = 'Pending Approval';
        statusBadge.className = 'status-badge pending';
    }
    
    // Created date
    const createdDate = new Date(user.createdAt);
    document.getElementById('profileCreatedAt').textContent = createdDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Update edit form with current values
function updateEditForm(user) {
    document.getElementById('editName').value = user.name || '';
    document.getElementById('editDepartment').value = user.department || '';
    document.getElementById('editPhone').value = user.phone || '';
    document.getElementById('editAddress').value = user.address || '';
    
    // Role-specific fields
    if (user.role === 'student') {
        document.getElementById('editStudentIdGroup').style.display = 'block';
        document.getElementById('editEmployeeIdGroup').style.display = 'none';
        document.getElementById('editStudentId').value = user.studentId || '';
    } else {
        document.getElementById('editStudentIdGroup').style.display = 'none';
        document.getElementById('editEmployeeIdGroup').style.display = 'block';
        document.getElementById('editEmployeeId').value = user.employeeId || '';
    }
}

// Show section
function showSection(section) {
    // Update nav items
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    event.target.closest('.nav-item').classList.add('active');
    
    // Update sections
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    
    // Update page title and show section
    const pageTitle = document.getElementById('pageTitle');
    
    switch (section) {
        case 'profile':
            document.getElementById('profileSection').classList.add('active');
            pageTitle.textContent = 'My Profile';
            break;
        case 'edit-profile':
            document.getElementById('editProfileSection').classList.add('active');
            pageTitle.textContent = 'Edit Profile';
            break;
    }
}

// Edit profile form submission
document.getElementById('editProfileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const updateData = {
        name: document.getElementById('editName').value,
        department: document.getElementById('editDepartment').value,
        phone: document.getElementById('editPhone').value,
        address: document.getElementById('editAddress').value
    };
    
    if (currentUser.role === 'student') {
        updateData.studentId = document.getElementById('editStudentId').value;
    } else {
        updateData.employeeId = document.getElementById('editEmployeeId').value;
    }
    
    try {
        const response = await fetch(`${API_URL}/user/${currentUser._id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updateData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showEditMessage('Profile updated successfully!', 'success');
            loadUserProfile();
            setTimeout(() => {
                showSection('profile');
            }, 1500);
        } else {
            showEditMessage(data.error, 'error');
        }
    } catch (error) {
        console.error('Update error:', error);
        showEditMessage('Failed to update profile', 'error');
    }
});

// Show edit message
function showEditMessage(message, type) {
    const messageEl = document.getElementById('editMessage');
    messageEl.textContent = message;
    messageEl.className = `message ${type}`;
    
    setTimeout(() => {
        messageEl.className = 'message';
    }, 3000);
}

// Logout
function logout() {
    localStorage.removeItem('user');
    window.location.href = '/';
}
