// Utility Functions
function showLoader(text = "Loading...") {
    document.getElementById('loaderText').textContent = text;
    document.getElementById('loader').classList.add('active');
}

function hideLoader() {
    document.getElementById('loader').classList.remove('active');
}

function showError(elementId, message) {
    const errorEl = document.getElementById(elementId);
    const inputEl = document.getElementById(elementId.replace('Error', ''));
    if (errorEl) errorEl.textContent = message;
    if (inputEl) inputEl.classList.add('input-error');
}

function clearError(elementId) {
    const errorEl = document.getElementById(elementId);
    const inputEl = document.getElementById(elementId.replace('Error', ''));
    if (errorEl) errorEl.textContent = '';
    if (inputEl) inputEl.classList.remove('input-error');
}

function clearAllErrors() {
    document.querySelectorAll('.error-message').forEach(el => el.textContent = '');
    document.querySelectorAll('input').forEach(el => el.classList.remove('input-error'));
}

// Tab Navigation
const loginTab = document.getElementById('loginTab');
const registerTab = document.getElementById('registerTab');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');

loginTab.addEventListener('click', () => {
    loginForm.classList.add('active');
    registerForm.classList.remove('active');
    loginTab.classList.add('active');
    registerTab.classList.remove('active');
    clearAllErrors();
});

registerTab.addEventListener('click', () => {
    registerForm.classList.add('active');
    loginForm.classList.remove('active');
    registerTab.classList.add('active');
    loginTab.classList.remove('active');
    clearAllErrors();
});

// Get all users from localStorage
function getAllUsers() {
    const users = localStorage.getItem('users');
    return users ? JSON.parse(users) : [];
}

// Save users to localStorage
function saveUsers(users) {
    localStorage.setItem('users', JSON.stringify(users));
}

// Initialize database if not exists
function initializeDatabase() {
    if (!localStorage.getItem('users')) {
        localStorage.setItem('users', JSON.stringify([]));
    }
    if (!localStorage.getItem('transactions')) {
        localStorage.setItem('transactions', JSON.stringify([]));
    }
    if (!localStorage.getItem('fraudLogs')) {
        localStorage.setItem('fraudLogs', JSON.stringify([]));
    }
    // Create admin account
    const users = getAllUsers();
    const adminExists = users.some(u => u.email === 'admin@moneytransfer.com');
    if (!adminExists) {
        users.push({
            id: Date.now(),
            name: 'Admin',
            email: 'admin@moneytransfer.com',
            mobile: '9999999999',
            password: hashPassword('admin123'),
            balance: 100000,
            isAdmin: true,
            accountNumber: 'ADMIN001',
            createdAt: new Date().toLocaleString(),
            blockedUsers: []
        });
        saveUsers(users);
    }
}

// Simple Password Hash (not production grade - for demo only)
function hashPassword(password) {
    return btoa(password);
}

function verifyPassword(password, hash) {
    return btoa(password) === hash;
}

// Validate Register Form
function validateRegisterForm() {
    let isValid = true;
    clearAllErrors();

    const regName = document.getElementById('regName').value.trim();
    const regEmail = document.getElementById('regEmail').value.trim();
    const regMobile = document.getElementById('regMobile').value.trim();
    const regBalance = document.getElementById('regBalance').value;
    const regPassword = document.getElementById('regPassword').value;

    // Name validation
    if (!regName) {
        showError('regNameError', 'Full name is required');
        isValid = false;
    } else if (regName.length < 2) {
        showError('regNameError', 'Name must be at least 2 characters');
        isValid = false;
    }

    // Email validation
    if (!regEmail) {
        showError('regEmailError', 'Email is required');
        isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail)) {
        showError('regEmailError', 'Invalid email format');
        isValid = false;
    } else {
        const users = getAllUsers();
        if (users.some(u => u.email === regEmail)) {
            showError('regEmailError', 'Email already registered');
            isValid = false;
        }
    }

    // Mobile validation
    if (!regMobile) {
        showError('regMobileError', 'Mobile number is required');
        isValid = false;
    } else if (!/^\d{10}$/.test(regMobile)) {
        showError('regMobileError', 'Mobile must be 10 digits');
        isValid = false;
    }

    // Balance validation
    if (!regBalance || regBalance < 0) {
        showError('regBalanceError', 'Please enter valid initial balance');
        isValid = false;
    }

    // Password validation
    if (!regPassword) {
        showError('regPasswordError', 'Password is required');
        isValid = false;
    } else if (regPassword.length < 6) {
        showError('regPasswordError', 'Password must be at least 6 characters');
        isValid = false;
    }

    return isValid;
}

// Handle Register
function handleRegister(e) {
    e.preventDefault();

    if (!validateRegisterForm()) return;

    showLoader('Creating your account...');

    setTimeout(() => {
        const userData = {
            id: Date.now(),
            name: document.getElementById('regName').value.trim(),
            email: document.getElementById('regEmail').value.trim(),
            mobile: document.getElementById('regMobile').value.trim(),
            password: hashPassword(document.getElementById('regPassword').value),
            balance: parseFloat(document.getElementById('regBalance').value),
            isAdmin: false,
            accountNumber: 'ACC' + Date.now(),
            createdAt: new Date().toLocaleString(),
            blockedUsers: [],
            lastLoginAt: null,
            deviceLocation: null,
            dailyTransferCount: 0,
            lastTransferTime: null
        };

        const users = getAllUsers();
        users.push(userData);
        saveUsers(users);

        localStorage.setItem('currentUser', JSON.stringify(userData));
        hideLoader();

        alert('✅ Account created successfully!');
        window.location.href = 'dashboard.html';
    }, 1500);
}

// Validate Login Form
function validateLoginForm() {
    let isValid = true;
    clearAllErrors();

    const loginEmail = document.getElementById('loginEmail').value.trim();
    const loginPassword = document.getElementById('loginPassword').value;

    if (!loginEmail) {
        showError('loginEmailError', 'Email is required');
        isValid = false;
    }

    if (!loginPassword) {
        showError('loginPasswordError', 'Password is required');
        isValid = false;
    }

    return isValid;
}

// Handle Login
function handleLogin(e) {
    e.preventDefault();

    if (!validateLoginForm()) return;

    showLoader('Authenticating...');

    setTimeout(() => {
        const loginEmail = document.getElementById('loginEmail').value.trim();
        const loginPassword = document.getElementById('loginPassword').value;

        const users = getAllUsers();
        const user = users.find(u => u.email === loginEmail);

        if (!user || !verifyPassword(loginPassword, user.password)) {
            hideLoader();
            showError('loginPasswordError', 'Invalid email or password');
            return;
        }

        // Update last login
        user.lastLoginAt = new Date().toLocaleString();
        user.deviceLocation = 'Local Device';
        saveUsers(users);

        localStorage.setItem('currentUser', JSON.stringify(user));
        hideLoader();

        alert('✅ Login successful!');
        if (user.isAdmin) {
            window.location.href = 'admin.html';
        } else {
            window.location.href = 'dashboard.html';
        }
    }, 1500);
}

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    initializeDatabase();
    document.getElementById('loginForm').reset();
    document.getElementById('registerForm').reset();
});
