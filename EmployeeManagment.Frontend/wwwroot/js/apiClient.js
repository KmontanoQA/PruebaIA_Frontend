/**
 * Enhanced API Client with retry logic and better error handling
 */
class ApiClient {
    constructor() {
        this.baseUrl = API_CONFIG.BACKEND.BASE_URL;
        this.timeout = API_CONFIG.BACKEND.TIMEOUT;
        this.retryAttempts = API_CONFIG.BACKEND.RETRY_ATTEMPTS;
    }

    async makeRequest(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const defaultOptions = {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                ...this.getAuthHeaders()
            },
            ...options
        };

        // Add timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);
        defaultOptions.signal = controller.signal;

        let lastError;
        
        for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
            try {
                const response = await fetch(url, defaultOptions);
                clearTimeout(timeoutId);
                
                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    throw new ApiError(
                        errorData.message || `HTTP ${response.status}`,
                        response.status,
                        errorData
                    );
                }
                
                return response;
            } catch (error) {
                lastError = error;
                
                // Don't retry on authentication errors or client errors (4xx)
                if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
                    throw error;
                }
                
                // Don't retry on abort (timeout)
                if (error.name === 'AbortError') {
                    throw new ApiError('Request timeout', 408);
                }
                
                // Wait before retry (exponential backoff)
                if (attempt < this.retryAttempts) {
                    await this.delay(Math.pow(2, attempt - 1) * 1000);
                }
            }
        }
        
        clearTimeout(timeoutId);
        throw lastError;
    }

    getAuthHeaders() {
        const token = localStorage.getItem('authToken');
        return token ? { 'Authorization': `Bearer ${token}` } : {};
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Convenience methods
    async get(endpoint, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const url = queryString ? `${endpoint}?${queryString}` : endpoint;
        return this.makeRequest(url);
    }

    async post(endpoint, data) {
        return this.makeRequest(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async put(endpoint, data) {
        return this.makeRequest(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    async patch(endpoint, data = {}) {
        return this.makeRequest(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    }

    async delete(endpoint) {
        return this.makeRequest(endpoint, {
            method: 'DELETE'
        });
    }

    // Health check
    async ping() {
        try {
            const response = await this.get(API_CONFIG.ENDPOINTS.PING);
            return await response.json();
        } catch (error) {
            throw new ApiError('API server unavailable', 503);
        }
    }
}

// Custom error class for API errors
class ApiError extends Error {
    constructor(message, status = 500, data = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.data = data;
    }
}

// Create global instance
window.apiClient = new ApiClient();
window.ApiError = ApiError;
