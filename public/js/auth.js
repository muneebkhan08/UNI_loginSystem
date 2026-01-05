// Auth page JavaScript
const API_URL = 'http://localhost:3000/api';

// Show login form
function showLogin() {
    document.getElementById('loginForm').classList.add('active');
    document.getElementById('registerForm').classList.remove('active');
    document.querySelector('.subtitle').textContent = 'Welcome back! Please sign in to continue';
    clearMessage();
}

// Show register form
function showRegister() {
    document.getElementById('loginForm').classList.remove('active');
    document.getElementById('registerForm').classList.add('active');
    document.querySelector('.subtitle').textContent = 'Create your account to get started';
    clearMessage();
}

// Toggle role-specific fields
function toggleRoleFields() {
    const role = document.getElementById('registerRole').value;
    const studentIdGroup = document.getElementById('studentIdGroup');
    const employeeIdGroup = document.getElementById('employeeIdGroup');
    
    studentIdGroup.style.display = role === 'student' ? 'block' : 'none';
    employeeIdGroup.style.display = role === 'teacher' ? 'block' : 'none';
    
    document.getElementById('studentId').required = role === 'student';
    document.getElementById('employeeId').required = role === 'teacher';
}

// Show message
function showMessage(message, type) {
    const messageEl = document.getElementById('message');
    messageEl.textContent = message;
    messageEl.className = `message ${type}`;
}

// Clear message
function clearMessage() {
    const messageEl = document.getElementById('message');
    messageEl.className = 'message';
    messageEl.textContent = '';
}

// Login form submission
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Store user data in localStorage
            localStorage.setItem('user', JSON.stringify(data.user));
            
            // Redirect based on role
            if (data.user.role === 'admin') {
                window.location.href = '/admin-dashboard';
            } else {
                window.location.href = '/user-dashboard';
            }
        } else {
            showMessage(data.error, 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showMessage('Failed to connect to server', 'error');
    }
});

// Register form submission
document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const role = document.getElementById('registerRole').value;
    const department = document.getElementById('registerDepartment').value;
    const studentId = document.getElementById('studentId').value;
    const employeeId = document.getElementById('employeeId').value;
    
    try {
        const response = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                name, 
                email, 
                password, 
                role, 
                department,
                studentId: role === 'student' ? studentId : null,
                employeeId: role === 'teacher' ? employeeId : null
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage(data.message, 'success');
            // Clear form and switch to login after 2 seconds
            setTimeout(() => {
                document.getElementById('registerForm').reset();
                showLogin();
            }, 2000);
        } else {
            showMessage(data.error, 'error');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showMessage('Failed to connect to server', 'error');
    }
});

// Check if user is already logged in
document.addEventListener('DOMContentLoaded', () => {
    const user = localStorage.getItem('user');
    if (user) {
        const userData = JSON.parse(user);
        if (userData.role === 'admin') {
            window.location.href = '/admin-dashboard';
        } else {
            window.location.href = '/user-dashboard';
        }
    }
});
