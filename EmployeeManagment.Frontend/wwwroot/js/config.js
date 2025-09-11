/**
 * Configuration file for API endpoints and settings
 */

const API_CONFIG = {
    // Backend API configuration
    BACKEND: {
        BASE_URL: 'http://localhost:5051/api',
        TIMEOUT: 10000, // 10 seconds
        RETRY_ATTEMPTS: 3
    },
    
    // Frontend configuration
    FRONTEND: {
        BASE_URL: 'http://localhost:5156',
        HTTPS_URL: 'https://localhost:7034'
    },
    
    // Demo mode configuration
    DEMO: {
        ENABLED: true,
        USERS: {
            'admin': { 
                password: 'admin123', 
                user: { 
                    id: 1, 
                    username: 'admin', 
                    email: 'admin@demo.com', 
                    firstName: 'Admin', 
                    lastName: 'User', 
                    isActive: true 
                } 
            },
            'user': { 
                password: 'user123', 
                user: { 
                    id: 2, 
                    username: 'user', 
                    email: 'user@demo.com', 
                    firstName: 'Demo', 
                    lastName: 'User', 
                    isActive: true 
                } 
            },
            'manager': { 
                password: 'manager123', 
                user: { 
                    id: 3, 
                    username: 'manager', 
                    email: 'manager@demo.com', 
                    firstName: 'Manager', 
                    lastName: 'Demo', 
                    isActive: true 
                } 
            }
        }
    },
    
    // JWT Token configuration
    TOKEN: {
        EXPIRY_MINUTES: 30,
        REFRESH_THRESHOLD_MINUTES: 5 // Refresh token when 5 minutes left
    },
    
    // API Endpoints
    ENDPOINTS: {
        AUTH: {
            LOGIN: '/auth/login',
            LOGOUT: '/auth/logout'
        },
        USERS: {
            BASE: '/users',
            TOGGLE_STATUS: (id) => `/users/${id}/toggle-status`
        },
        EMPLOYEES: {
            BASE: '/employees',
            TOGGLE_STATUS: (id) => `/employees/${id}/toggle-active`
        },
        DEPARTMENTS: {
            BASE: '/departments',
            TOGGLE_STATUS: (id) => `/departments/${id}/toggle-status`
        },
        PING: '/ping'
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = API_CONFIG;
} else {
    window.API_CONFIG = API_CONFIG;
}
