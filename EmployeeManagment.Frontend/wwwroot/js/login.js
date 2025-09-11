/**
 * Login Page JavaScript
 * Handles login form submission and authentication
 */

class LoginManager {
    constructor() {
        this.loginForm = document.getElementById('loginForm');
        this.loginButton = document.getElementById('loginButton');
        this.loginError = document.getElementById('loginError');
        this.loginErrorMessage = document.getElementById('loginErrorMessage');
        
        this.initializeEventListeners();
        this.checkExistingAuth();
    }

    initializeEventListeners() {
        // Form submission
        this.loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        
        // Enter key on form fields
        const formInputs = this.loginForm.querySelectorAll('input');
        formInputs.forEach(input => {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.handleLogin(e);
                }
            });
        });

        // Clear error on input
        formInputs.forEach(input => {
            input.addEventListener('input', () => this.clearError());
        });

        // Demo credentials buttons
        window.fillDemoCredentials = (username, password) => {
            document.getElementById('username').value = username;
            document.getElementById('password').value = password;
            this.clearError();
        };
    }

    checkExistingAuth() {
        // If user is already authenticated, redirect to dashboard
        if (userService.isAuthenticated()) {
            this.redirectToDashboard();
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        
        const formData = new FormData(this.loginForm);
        const username = formData.get('username').trim();
        const password = formData.get('password');
        const rememberMe = formData.get('rememberMe') === 'on';

        // Basic validation
        if (!username || !password) {
            this.showError('Please enter both username and password');
            return;
        }

        try {
            this.setLoading(true);
            this.clearError();

            // Attempt login
            const result = await userService.login(username, password);
            
            // Handle remember me
            if (rememberMe) {
                localStorage.setItem('rememberUser', username);
            } else {
                localStorage.removeItem('rememberUser');
            }

            // Show success and redirect
            this.showSuccess(result.user);
            
        } catch (error) {
            console.error('Login error:', error);
            this.showError(this.getErrorMessage(error));
        } finally {
            this.setLoading(false);
        }
    }

    showSuccess(user) {
        // Show success modal
        const successModal = new bootstrap.Modal(document.getElementById('successModal'));
        successModal.show();
        
        // Redirect after a short delay
        setTimeout(() => {
            this.redirectToDashboard();
        }, 1500);
    }

    redirectToDashboard() {
        // Check if we have a return URL
        const urlParams = new URLSearchParams(window.location.search);
        const returnUrl = urlParams.get('returnUrl');
        
        if (returnUrl) {
            window.location.href = decodeURIComponent(returnUrl);
        } else {
            // Default redirect to dashboard or main page
            window.location.href = 'index.html';
        }
    }

    setLoading(isLoading) {
        this.loginButton.disabled = isLoading;
        
        if (isLoading) {
            this.loginButton.classList.add('loading');
        } else {
            this.loginButton.classList.remove('loading');
        }
        
        // Disable form inputs during loading
        const formInputs = this.loginForm.querySelectorAll('input');
        formInputs.forEach(input => {
            input.disabled = isLoading;
        });
    }

    showError(message) {
        this.loginErrorMessage.textContent = message;
        this.loginError.classList.remove('d-none');
        
        // Auto-hide error after 5 seconds
        setTimeout(() => {
            this.clearError();
        }, 5000);
        
        // Focus on username field
        document.getElementById('username').focus();
    }

    clearError() {
        this.loginError.classList.add('d-none');
        this.loginErrorMessage.textContent = '';
    }

    getErrorMessage(error) {
        if (error.message) {
            // Handle specific error messages
            const message = error.message.toLowerCase();
            
            if (message.includes('invalid username') || message.includes('invalid password')) {
                return 'Invalid username or password. Please try again.';
            }
            
            if (message.includes('network') || message.includes('fetch')) {
                return 'Unable to connect to the server. Please check your connection.';
            }
            
            if (message.includes('unauthorized')) {
                return 'Access denied. Please check your credentials.';
            }
            
            return error.message;
        }
        
        return 'An unexpected error occurred. Please try again.';
    }
}

// Auto-fill remembered username
document.addEventListener('DOMContentLoaded', function() {
    const rememberedUser = localStorage.getItem('rememberUser');
    if (rememberedUser) {
        document.getElementById('username').value = rememberedUser;
        document.getElementById('rememberMe').checked = true;
        document.getElementById('password').focus();
    } else {
        document.getElementById('username').focus();
    }
    
    // Initialize login manager
    window.loginManager = new LoginManager();
});

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + Enter to submit form
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.dispatchEvent(new Event('submit'));
        }
    }
    
    // Escape to clear form
    if (e.key === 'Escape') {
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.reset();
            document.getElementById('username').focus();
            window.loginManager.clearError();
        }
    }
});

// Handle browser back/forward navigation
window.addEventListener('popstate', function() {
    if (userService.isAuthenticated()) {
        window.loginManager.redirectToDashboard();
    }
});

// Prevent form submission on Enter in non-submit elements
document.addEventListener('keypress', function(e) {
    if (e.key === 'Enter' && e.target.type !== 'submit' && e.target.tagName !== 'BUTTON') {
        const form = e.target.closest('form');
        if (form && form.id === 'loginForm') {
            e.preventDefault();
            form.dispatchEvent(new Event('submit'));
        }
    }
});
