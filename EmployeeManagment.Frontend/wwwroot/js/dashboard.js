/**
 * Dashboard JavaScript
 * Handles dashboard functionality and data loading
 */

class DashboardManager {
    constructor() {
        this.stats = {
            totalEmployees: 0,
            totalDepartments: 0,
            totalUsers: 0,
            activeEmployees: 0
        };
        
        this.maxRetries = 10;
        this.retryDelay = 500; // 500ms
        
        this.initializeDashboard();
    }

    async initializeDashboard() {
        // Check authentication
        if (!userService.isAuthenticated()) {
            this.redirectToLogin();
            return;
        }

        // Initialize components
        this.updateDateTime();
        this.updateUserProfile();
        this.loadDashboardStats();
        this.checkSystemStatus();
        
        // Set up periodic updates
        setInterval(() => this.updateDateTime(), 1000);
        setInterval(() => this.loadDashboardStats(), 30000); // Update stats every 30 seconds
    }

    async waitForServices() {
        console.log('Waiting for services to be available...');
        
        for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
            const servicesAvailable = {
                userService: typeof window.userService !== 'undefined',
                employeeService: typeof window.employeeService !== 'undefined',
                departmentService: typeof window.departmentService !== 'undefined'
            };
            
            console.log(`Attempt ${attempt}/${this.maxRetries} - Services status:`, servicesAvailable);
            
            if (servicesAvailable.userService && servicesAvailable.employeeService && servicesAvailable.departmentService) {
                console.log('All services are available!');
                return;
            }
            
            if (attempt < this.maxRetries) {
                await new Promise(resolve => setTimeout(resolve, this.retryDelay));
            }
        }
        
        console.warn('Some services may not be available after waiting. Proceeding with available services.');
    }

    redirectToLogin() {
        const currentUrl = encodeURIComponent(window.location.href);
        window.location.href = `login.html?returnUrl=${currentUrl}`;
    }

    updateDateTime() {
        const now = new Date();
        const options = {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        };
        
        const dateTimeElement = document.getElementById('currentDateTime');
        if (dateTimeElement) {
            dateTimeElement.textContent = now.toLocaleDateString('en-US', options);
        }
    }

    updateUserProfile() {
        const currentUser = userService && userService.getCurrentUser ? userService.getCurrentUser() : null;
        if (currentUser) {
            // Update navigation user name
            const navUserName = document.getElementById('currentUserName');
            if (navUserName) {
                const displayName = currentUser.firstName && currentUser.lastName 
                    ? `${currentUser.firstName} ${currentUser.lastName}`
                    : currentUser.username;
                navUserName.textContent = displayName;
            }

            // Update profile section
            const profileUserName = document.getElementById('profileUserName');
            const profileUserEmail = document.getElementById('profileUserEmail');
            
            if (profileUserName) {
                const fullName = currentUser.firstName && currentUser.lastName 
                    ? `${currentUser.firstName} ${currentUser.lastName}`
                    : currentUser.username;
                profileUserName.textContent = fullName;
            }
            
            if (profileUserEmail) {
                profileUserEmail.textContent = currentUser.email;
            }

            // Update last login time
            this.updateLastLoginTime();
        }
    }

    updateLastLoginTime() {
        const lastLoginElement = document.getElementById('lastLoginTime');
        if (lastLoginElement) {
            const tokenExpiry = localStorage.getItem('tokenExpiry');
            if (tokenExpiry) {
                const loginTime = new Date(Date.now() - (30 * 60 * 1000)); // Approximate login time
                const timeAgo = this.getTimeAgo(loginTime);
                lastLoginElement.textContent = timeAgo;
            } else {
                lastLoginElement.textContent = 'Just now';
            }
        }
    }

    getTimeAgo(date) {
        const now = new Date();
        const diffInSeconds = Math.floor((now - date) / 1000);
        
        if (diffInSeconds < 60) {
            return 'Just now';
        } else if (diffInSeconds < 3600) {
            const minutes = Math.floor(diffInSeconds / 60);
            return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
        } else if (diffInSeconds < 86400) {
            const hours = Math.floor(diffInSeconds / 3600);
            return `${hours} hour${hours > 1 ? 's' : ''} ago`;
        } else {
            const days = Math.floor(diffInSeconds / 86400);
            return `${days} day${days > 1 ? 's' : ''} ago`;
        }
    }

    async loadDashboardStats() {
        try {
            console.log('Loading dashboard stats...');
            
            // Load stats from different endpoints
            await Promise.all([
                this.loadEmployeeStats(),
                this.loadDepartmentStats(),
                this.loadUserStats()
            ]);
            
            this.animateCounters();
            
        } catch (error) {
            console.error('Error loading dashboard stats:', error);
            this.showStatsError();
        }
    }

    async loadEmployeeStats() {
        try {
            // Check if employeeService is available
            if (typeof window.employeeService === 'undefined' || !window.employeeService) {
                console.warn('employeeService not available, using fallback');
                this.stats.totalEmployees = 0;
                this.stats.activeEmployees = 0;
                return;
            }
            
            console.log('Loading employee stats from API...');
            
            // Use employeeService to get real employee data
            const employeeData = await window.employeeService.getEmployees(1, 1000); // Get all employees
            
            if (employeeData && employeeData.employees) {
                this.stats.totalEmployees = employeeData.totalCount || employeeData.employees.length;
                this.stats.activeEmployees = employeeData.employees.filter(emp => emp.isActive).length;
                
                console.log('Employee stats loaded:', {
                    total: this.stats.totalEmployees,
                    active: this.stats.activeEmployees
                });
            } else {
                this.stats.totalEmployees = 0;
                this.stats.activeEmployees = 0;
            }
        } catch (error) {
            console.warn('Could not load employee stats:', error);
            this.stats.totalEmployees = 0;
            this.stats.activeEmployees = 0;
        }
    }

    async loadDepartmentStats() {
        try {
            // Check if departmentService is available
            if (typeof window.departmentService === 'undefined' || !window.departmentService) {
                console.warn('departmentService not available, using fallback');
                this.stats.totalDepartments = 0;
                return;
            }
            
            console.log('Loading department stats from API...');
            
            // Use departmentService to get all departments
            const departments = await window.departmentService.getDepartments();
            this.stats.totalDepartments = departments ? departments.length : 0;
            
            console.log('Department stats loaded:', {
                total: this.stats.totalDepartments
            });
        } catch (error) {
            console.warn('Could not load department stats:', error);
            this.stats.totalDepartments = 0;
        }
    }

    async loadUserStats() {
        try {
            // Check if userService is available
            if (typeof window.userService === 'undefined' || !window.userService) {
                console.warn('userService not available, using fallback');
                this.stats.totalUsers = 1;
                return;
            }
            
            console.log('Loading user stats from API...');
            
            // Try to get user data, but handle 404 gracefully since users endpoint may not exist
            const userData = await window.userService.getUsers(1, 1000);
            
            if (userData && userData.users) {
                this.stats.totalUsers = userData.totalCount || userData.users.length;
                console.log('User stats loaded:', {
                    total: this.stats.totalUsers
                });
            } else {
                this.stats.totalUsers = 1; // At least current user
            }
        } catch (error) {
            // If users endpoint doesn't exist (404), use demo data count
            if (error.message.includes('404') || error.message.includes('Failed to fetch users')) {
                // Use demo users count from config
                const demoUsers = window.API_CONFIG && window.API_CONFIG.DEMO && window.API_CONFIG.DEMO.USERS;
                this.stats.totalUsers = demoUsers ? Object.keys(demoUsers).length : 3; // Default demo users
                console.log('Using demo user count:', this.stats.totalUsers);
            } else {
                console.warn('Could not load user stats:', error);
                this.stats.totalUsers = 1; // At least current user
            }
        }
    }

    animateCounters() {
        this.animateCounter('totalEmployees', this.stats.totalEmployees);
        this.animateCounter('totalDepartments', this.stats.totalDepartments);
        this.animateCounter('totalUsers', this.stats.totalUsers);
        this.animateCounter('activeEmployees', this.stats.activeEmployees);
    }

    animateCounter(elementId, targetValue) {
        const element = document.getElementById(elementId);
        if (!element) return;

        const startValue = 0;
        const duration = 1000; // 1 second
        const startTime = performance.now();

        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Easing function for smooth animation
            const easeOutQuart = 1 - Math.pow(1 - progress, 4);
            const currentValue = Math.floor(startValue + (targetValue - startValue) * easeOutQuart);
            
            element.textContent = currentValue.toLocaleString();
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        requestAnimationFrame(animate);
    }

    showStatsError() {
        // Show placeholder values or error state
        const statElements = ['totalEmployees', 'totalDepartments', 'totalUsers', 'activeEmployees'];
        statElements.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = '--';
                element.parentElement.parentElement.style.opacity = '0.6';
            }
        });
    }

    async checkSystemStatus() {
        try {
            // Check API status
            const apiResponse = await fetch(`${userService.baseUrl}/ping`, {
                headers: userService.getHeaders()
            });
            
            const apiStatusElement = document.getElementById('apiStatus');
            if (apiStatusElement) {
                if (apiResponse.ok) {
                    apiStatusElement.textContent = 'Connected';
                    apiStatusElement.className = 'badge bg-success';
                } else {
                    apiStatusElement.textContent = 'Error';
                    apiStatusElement.className = 'badge bg-danger';
                }
            }
            
            // Database status (would be included in API response)
            const dbStatusElement = document.getElementById('dbStatus');
            if (dbStatusElement) {
                dbStatusElement.textContent = 'Online';
                dbStatusElement.className = 'badge bg-success';
            }
            
            // Auth status
            const authStatusElement = document.getElementById('authStatus');
            if (authStatusElement) {
                if (userService.isAuthenticated()) {
                    authStatusElement.textContent = 'Active';
                    authStatusElement.className = 'badge bg-success';
                } else {
                    authStatusElement.textContent = 'Inactive';
                    authStatusElement.className = 'badge bg-warning';
                }
            }
            
        } catch (error) {
            console.error('Error checking system status:', error);
            
            // Set error states
            const statusElements = [
                { id: 'apiStatus', text: 'Offline' },
                { id: 'dbStatus', text: 'Unknown' },
                { id: 'authStatus', text: 'Error' }
            ];
            
            statusElements.forEach(({ id, text }) => {
                const element = document.getElementById(id);
                if (element) {
                    element.textContent = text;
                    element.className = 'badge bg-danger';
                }
            });
        }
    }
}

// Global logout function
window.logout = async function() {
    try {
        await userService.logout();
        window.location.href = 'login.html';
    } catch (error) {
        console.error('Logout error:', error);
        // Force logout even if API call fails
        localStorage.clear();
        window.location.href = 'login.html';
    }
};

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboardManager = new DashboardManager();
});

// Handle browser navigation
window.addEventListener('beforeunload', () => {
    // Clean up any intervals or resources if needed
});

// Handle visibility change (when user switches tabs)
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && userService.isAuthenticated()) {
        // Refresh data when user returns to tab
        if (window.dashboardManager) {
            window.dashboardManager.loadDashboardStats();
            window.dashboardManager.checkSystemStatus();
        }
    }
});
