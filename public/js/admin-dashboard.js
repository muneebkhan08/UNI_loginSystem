// Admin Dashboard JavaScript
const API_URL = 'http://localhost:3000/api';
let currentAdmin = null;
let allUsers = [];

// Check authentication
function checkAuth() {
    const user = localStorage.getItem('user');
    if (!user) {
        window.location.href = '/';
        return null;
    }
    const userData = JSON.parse(user);
    if (userData.role !== 'admin') {
        window.location.href = '/user-dashboard';
        return null;
    }
    return userData;
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', () => {
    currentAdmin = checkAuth();
    if (currentAdmin) {
        document.getElementById('adminName').textContent = currentAdmin.name;
        loadDashboardData();
    }
});

// Load all dashboard data
async function loadDashboardData() {
    await Promise.all([loadStats(), loadUsers()]);
}

// Load statistics
async function loadStats() {
    try {
        const response = await fetch(`${API_URL}/admin/stats`);
        const stats = await response.json();
        
        document.getElementById('totalUsers').textContent = stats.totalUsers;
        document.getElementById('pendingApproval').textContent = stats.pendingApproval;
        document.getElementById('totalTeachers').textContent = stats.teachers;
        document.getElementById('totalStudents').textContent = stats.students;
        document.getElementById('pendingCount').textContent = stats.pendingApproval;
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Load users
async function loadUsers() {
    try {
        const response = await fetch(`${API_URL}/admin/users`);
        allUsers = await response.json();
        
        renderRecentUsers();
        renderPendingUsers();
        renderAllUsers();
        renderTeachers();
        renderStudents();
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Get status badge HTML
function getStatusBadge(isApproved) {
    return isApproved 
        ? '<span class="status-badge approved">Approved</span>'
        : '<span class="status-badge pending">Pending</span>';
}

// Get role badge HTML
function getRoleBadge(role) {
    return `<span class="role-badge ${role}">${role.charAt(0).toUpperCase() + role.slice(1)}</span>`;
}

// Render recent users (overview)
function renderRecentUsers() {
    const tbody = document.getElementById('recentUsersTable');
    const recentUsers = allUsers.slice(0, 5);
    
    if (recentUsers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No users registered yet</td></tr>';
        return;
    }
    
    tbody.innerHTML = recentUsers.map(user => `
        <tr>
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td>${getRoleBadge(user.role)}</td>
            <td>${user.department || '-'}</td>
            <td>${getStatusBadge(user.isApproved)}</td>
            <td>${formatDate(user.createdAt)}</td>
        </tr>
    `).join('');
}

// Render pending users
function renderPendingUsers() {
    const tbody = document.getElementById('pendingUsersTable');
    const pendingUsers = allUsers.filter(u => !u.isApproved);
    
    if (pendingUsers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No pending approvals</td></tr>';
        return;
    }
    
    tbody.innerHTML = pendingUsers.map(user => `
        <tr>
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td>${getRoleBadge(user.role)}</td>
            <td>${user.department || '-'}</td>
            <td>${user.role === 'student' ? user.studentId || '-' : user.employeeId || '-'}</td>
            <td>${formatDate(user.createdAt)}</td>
            <td class="actions">
                <button class="btn btn-success btn-sm" onclick="approveUser('${user._id}')">Approve</button>
                <button class="btn btn-danger btn-sm" onclick="confirmDelete('${user._id}', '${user.name}')">Delete</button>
            </td>
        </tr>
    `).join('');
}

// Render all users
function renderAllUsers(users = allUsers) {
    const tbody = document.getElementById('allUsersTable');
    
    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No users found</td></tr>';
        return;
    }
    
    tbody.innerHTML = users.map(user => `
        <tr>
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td>${getRoleBadge(user.role)}</td>
            <td>${user.department || '-'}</td>
            <td>${getStatusBadge(user.isApproved)}</td>
            <td class="actions">
                <button class="btn btn-secondary btn-sm" onclick="viewUser('${user._id}')">View</button>
                ${user.isApproved 
                    ? `<button class="btn btn-sm" style="background: var(--warning); color: white;" onclick="rejectUser('${user._id}')">Revoke</button>`
                    : `<button class="btn btn-success btn-sm" onclick="approveUser('${user._id}')">Approve</button>`
                }
                <button class="btn btn-danger btn-sm" onclick="confirmDelete('${user._id}', '${user.name}')">Delete</button>
            </td>
        </tr>
    `).join('');
}

// Render teachers
function renderTeachers() {
    const tbody = document.getElementById('teachersTable');
    const teachers = allUsers.filter(u => u.role === 'teacher');
    
    if (teachers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No teachers registered yet</td></tr>';
        return;
    }
    
    tbody.innerHTML = teachers.map(user => `
        <tr>
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td>${user.employeeId || '-'}</td>
            <td>${user.department || '-'}</td>
            <td>${getStatusBadge(user.isApproved)}</td>
            <td class="actions">
                <button class="btn btn-secondary btn-sm" onclick="viewUser('${user._id}')">View</button>
                ${user.isApproved 
                    ? `<button class="btn btn-sm" style="background: var(--warning); color: white;" onclick="rejectUser('${user._id}')">Revoke</button>`
                    : `<button class="btn btn-success btn-sm" onclick="approveUser('${user._id}')">Approve</button>`
                }
                <button class="btn btn-danger btn-sm" onclick="confirmDelete('${user._id}', '${user.name}')">Delete</button>
            </td>
        </tr>
    `).join('');
}

// Render students
function renderStudents() {
    const tbody = document.getElementById('studentsTable');
    const students = allUsers.filter(u => u.role === 'student');
    
    if (students.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No students registered yet</td></tr>';
        return;
    }
    
    tbody.innerHTML = students.map(user => `
        <tr>
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td>${user.studentId || '-'}</td>
            <td>${user.department || '-'}</td>
            <td>${getStatusBadge(user.isApproved)}</td>
            <td class="actions">
                <button class="btn btn-secondary btn-sm" onclick="viewUser('${user._id}')">View</button>
                ${user.isApproved 
                    ? `<button class="btn btn-sm" style="background: var(--warning); color: white;" onclick="rejectUser('${user._id}')">Revoke</button>`
                    : `<button class="btn btn-success btn-sm" onclick="approveUser('${user._id}')">Approve</button>`
                }
                <button class="btn btn-danger btn-sm" onclick="confirmDelete('${user._id}', '${user.name}')">Delete</button>
            </td>
        </tr>
    `).join('');
}

// Filter users
function filterUsers() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const filtered = allUsers.filter(user => 
        user.name.toLowerCase().includes(searchTerm) ||
        user.email.toLowerCase().includes(searchTerm) ||
        (user.department && user.department.toLowerCase().includes(searchTerm))
    );
    renderAllUsers(filtered);
}

// Show section
function showSection(section) {
    // Update nav items
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    event.target.closest('.nav-item').classList.add('active');
    
    // Hide all sections
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    
    // Show selected section and update title
    const pageTitle = document.getElementById('pageTitle');
    
    switch (section) {
        case 'overview':
            document.getElementById('overviewSection').classList.add('active');
            pageTitle.textContent = 'Dashboard Overview';
            break;
        case 'pending':
            document.getElementById('pendingSection').classList.add('active');
            pageTitle.textContent = 'Pending Approvals';
            break;
        case 'all-users':
            document.getElementById('allUsersSection').classList.add('active');
            pageTitle.textContent = 'All Users';
            break;
        case 'teachers':
            document.getElementById('teachersSection').classList.add('active');
            pageTitle.textContent = 'Teachers';
            break;
        case 'students':
            document.getElementById('studentsSection').classList.add('active');
            pageTitle.textContent = 'Students';
            break;
    }
}

// View user details
function viewUser(userId) {
    const user = allUsers.find(u => u._id === userId);
    if (!user) return;
    
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div class="modal-detail">
            <label>Name</label>
            <p>${user.name}</p>
        </div>
        <div class="modal-detail">
            <label>Email</label>
            <p>${user.email}</p>
        </div>
        <div class="modal-detail">
            <label>Role</label>
            <p>${user.role.charAt(0).toUpperCase() + user.role.slice(1)}</p>
        </div>
        <div class="modal-detail">
            <label>${user.role === 'student' ? 'Student ID' : 'Employee ID'}</label>
            <p>${user.role === 'student' ? user.studentId || '-' : user.employeeId || '-'}</p>
        </div>
        <div class="modal-detail">
            <label>Department</label>
            <p>${user.department || '-'}</p>
        </div>
        <div class="modal-detail">
            <label>Phone</label>
            <p>${user.phone || '-'}</p>
        </div>
        <div class="modal-detail">
            <label>Address</label>
            <p>${user.address || '-'}</p>
        </div>
        <div class="modal-detail">
            <label>Status</label>
            <p>${user.isApproved ? 'Approved' : 'Pending Approval'}</p>
        </div>
        <div class="modal-detail">
            <label>Registered On</label>
            <p>${formatDate(user.createdAt)}</p>
        </div>
    `;
    
    document.getElementById('userModal').classList.add('active');
}

// Close modal
function closeModal() {
    document.getElementById('userModal').classList.remove('active');
}

// Approve user
async function approveUser(userId) {
    try {
        const response = await fetch(`${API_URL}/admin/approve/${userId}`, {
            method: 'PUT'
        });
        
        if (response.ok) {
            loadDashboardData();
        }
    } catch (error) {
        console.error('Error approving user:', error);
    }
}

// Reject/Revoke user
async function rejectUser(userId) {
    try {
        const response = await fetch(`${API_URL}/admin/reject/${userId}`, {
            method: 'PUT'
        });
        
        if (response.ok) {
            loadDashboardData();
        }
    } catch (error) {
        console.error('Error rejecting user:', error);
    }
}

// Confirm delete
let userToDelete = null;

function confirmDelete(userId, userName) {
    userToDelete = userId;
    document.getElementById('confirmMessage').textContent = `Are you sure you want to delete "${userName}"? This action cannot be undone.`;
    document.getElementById('confirmModal').classList.add('active');
}

// Close confirm modal
function closeConfirmModal() {
    document.getElementById('confirmModal').classList.remove('active');
    userToDelete = null;
}

// Delete user
document.getElementById('confirmBtn').addEventListener('click', async () => {
    if (!userToDelete) return;
    
    try {
        const response = await fetch(`${API_URL}/admin/user/${userToDelete}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            closeConfirmModal();
            loadDashboardData();
        }
    } catch (error) {
        console.error('Error deleting user:', error);
    }
});

// Close modal on outside click
document.getElementById('userModal').addEventListener('click', (e) => {
    if (e.target.id === 'userModal') closeModal();
});

document.getElementById('confirmModal').addEventListener('click', (e) => {
    if (e.target.id === 'confirmModal') closeConfirmModal();
});

// Logout
function logout() {
    localStorage.removeItem('user');
    window.location.href = '/';
}
