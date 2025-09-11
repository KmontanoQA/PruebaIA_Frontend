/**
 * User Service - Handles all User-related API calls
 */
class UserService {
    constructor() {
        this.baseUrl = API_CONFIG.BACKEND.BASE_URL;
        this.token = localStorage.getItem('authToken');
        this.demoMode = localStorage.getItem('demoMode') === 'true';
        this.timeout = API_CONFIG.BACKEND.TIMEOUT;
    }

    // Get authorization headers
    getHeaders() {
        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }
        
        return headers;
    }

    // Update token
    setToken(token) {
        this.token = token;
        if (token) {
            localStorage.setItem('authToken', token);
        } else {
            localStorage.removeItem('authToken');
        }
    }

    // Login user
    async login(username, password) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), this.timeout);
            
            const response = await fetch(`${this.baseUrl}${API_CONFIG.ENDPOINTS.AUTH.LOGIN}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    username: username,
                    password: password
                }),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Login failed');
            }

            const data = await response.json();
            this.setToken(data.token);
            
            // Store user info
            localStorage.setItem('userInfo', JSON.stringify(data.user));
            localStorage.setItem('tokenExpiry', data.expiresAt);
            
            return data;
        } catch (error) {
            console.error('Login error:', error);
            
            // Check if it's a connection error and enable demo mode
            if (error.message.includes('Failed to fetch') || error.message.includes('ERR_CONNECTION_REFUSED')) {
                return this.demoLogin(username, password);
            }
            
            throw error;
        }
    }

    // Demo login for offline mode
    demoLogin(username, password) {
        // Use demo users from config
        const demoUsers = API_CONFIG.DEMO.USERS;

        const demoUser = demoUsers[username.toLowerCase()];
        
        if (!demoUser || demoUser.password !== password) {
            throw new Error('Invalid demo credentials. Try: admin/admin123 or user/user123');
        }

        // Set demo mode
        this.demoMode = true;
        
        // Generate fake token
        const fakeToken = 'demo-token-' + Date.now();
        const expiresAt = new Date(Date.now() + API_CONFIG.TOKEN.EXPIRY_MINUTES * 60 * 1000).toISOString();
        
        this.setToken(fakeToken);
        localStorage.setItem('userInfo', JSON.stringify(demoUser.user));
        localStorage.setItem('tokenExpiry', expiresAt);
        localStorage.setItem('demoMode', 'true');
        
        return {
            token: fakeToken,
            expiresAt: expiresAt,
            user: demoUser.user
        };
    }

    // Logout user
    async logout() {
        try {
            await fetch(`${this.baseUrl}${API_CONFIG.ENDPOINTS.AUTH.LOGOUT}`, {
                method: 'POST',
                headers: this.getHeaders()
            });
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            this.setToken(null);
            localStorage.removeItem('userInfo');
            localStorage.removeItem('tokenExpiry');
            localStorage.removeItem('demoMode');
            this.demoMode = false;
        }
    }

    // Check if user is authenticated
    isAuthenticated() {
        const token = localStorage.getItem('authToken');
        const expiry = localStorage.getItem('tokenExpiry');
        
        if (!token || !expiry) {
            return false;
        }
        
        const expiryDate = new Date(expiry);
        const now = new Date();
        
        if (now >= expiryDate) {
            this.logout();
            return false;
        }
        
        return true;
    }

    // Get current user info
    getCurrentUser() {
        const userInfo = localStorage.getItem('userInfo');
        return userInfo ? JSON.parse(userInfo) : null;
    }

    // Get all users (if there's an endpoint for this)
    async getUsers(page = 1, pageSize = 10, search = '') {
        try {
            let url = `${this.baseUrl}/users?page=${page}&pageSize=${pageSize}`;
            if (search) {
                url += `&search=${encodeURIComponent(search)}`;
            }

            const response = await fetch(url, {
                headers: this.getHeaders()
            });

            if (!response.ok) {
                throw new Error('Failed to fetch users');
            }

            const data = await response.json();
            const totalCount = response.headers.get('X-Total-Count');
            
            return {
                users: data,
                totalCount: totalCount ? parseInt(totalCount) : data.length
            };
        } catch (error) {
            console.error('Get users error:', error);
            throw error;
        }
    }

    // Create new user
    async createUser(userData) {
        try {
            const response = await fetch(`${this.baseUrl}/users`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(userData)
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to create user');
            }

            return await response.json();
        } catch (error) {
            console.error('Create user error:', error);
            throw error;
        }
    }

    // Update user
    async updateUser(userId, userData) {
        try {
            const response = await fetch(`${this.baseUrl}/users/${userId}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(userData)
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to update user');
            }

            return await response.json();
        } catch (error) {
            console.error('Update user error:', error);
            throw error;
        }
    }

    // Delete user
    async deleteUser(userId) {
        try {
            const response = await fetch(`${this.baseUrl}/users/${userId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });

            if (!response.ok) {
                throw new Error('Failed to delete user');
            }

            return true;
        } catch (error) {
            console.error('Delete user error:', error);
            throw error;
        }
    }

    // Toggle user status
    async toggleUserStatus(userId) {
        try {
            const response = await fetch(`${this.baseUrl}/users/${userId}/toggle-status`, {
                method: 'PATCH',
                headers: this.getHeaders()
            });

            if (!response.ok) {
                throw new Error('Failed to toggle user status');
            }

            return await response.json();
        } catch (error) {
            console.error('Toggle user status error:', error);
            throw error;
        }
    }
}

// Create global instance
window.userService = new UserService();
