/**
 * Connection Status Manager
 * Shows connection status and demo mode notifications
 */

class ConnectionStatusManager {
    constructor() {
        this.isOnline = navigator.onLine;
        this.apiConnected = false;
        this.demoMode = localStorage.getItem('demoMode') === 'true';
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;
        
        this.initializeStatusIndicator();
        this.checkApiConnection();
        
        // Listen for online/offline events
        window.addEventListener('online', () => this.handleOnlineStatus(true));
        window.addEventListener('offline', () => this.handleOnlineStatus(false));
        
        this.initialized = true;
    }

    initializeStatusIndicator() {
        // Create status indicator if it doesn't exist
        if (!document.getElementById('connectionStatus')) {
            const statusDiv = document.createElement('div');
            statusDiv.id = 'connectionStatus';
            statusDiv.className = 'connection-status';
            document.body.appendChild(statusDiv);
        }
        
        this.updateStatusDisplay();
    }

    async checkApiConnection() {
        try {
            // Check if userService exists and has baseUrl
            const baseUrl = window.userService?.baseUrl || API_CONFIG?.BACKEND?.BASE_URL || 'http://localhost:5051/api';
            
            const response = await fetch(`${baseUrl}/ping`, {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' },
                signal: AbortSignal.timeout(5000) // Modern timeout approach
            });
            
            this.apiConnected = response.ok;
        } catch (error) {
            this.apiConnected = false;
        }
        
        this.updateStatusDisplay();
    }

    handleOnlineStatus(online) {
        this.isOnline = online;
        if (online) {
            this.checkApiConnection();
        } else {
            this.apiConnected = false;
        }
        this.updateStatusDisplay();
    }

    updateStatusDisplay() {
        const statusElement = document.getElementById('connectionStatus');
        if (!statusElement) return;

        let statusHTML = '';
        let statusClass = 'connection-status';

        if (this.demoMode) {
            statusHTML = `
                <div class="status-item demo-mode">
                    <i class="bi bi-exclamation-triangle"></i>
                    <span>Demo Mode - API Unavailable</span>
                    <button onclick="connectionStatus.dismissDemo()" class="btn-close-status">×</button>
                </div>
            `;
            statusClass += ' demo-active';
        } else if (!this.isOnline) {
            statusHTML = `
                <div class="status-item offline">
                    <i class="bi bi-wifi-off"></i>
                    <span>No Internet Connection</span>
                </div>
            `;
            statusClass += ' offline';
        } else if (!this.apiConnected) {
            statusHTML = `
                <div class="status-item api-error">
                    <i class="bi bi-server"></i>
                    <span>API Server Unavailable</span>
                    <button onclick="connectionStatus.retryConnection()" class="btn-retry">Retry</button>
                </div>
            `;
            statusClass += ' api-error';
        }

        statusElement.className = statusClass;
        statusElement.innerHTML = statusHTML;
        
        // Auto-hide after 10 seconds if connected
        if (this.isOnline && this.apiConnected && !this.demoMode) {
            setTimeout(() => {
                statusElement.style.display = 'none';
            }, 10000);
        } else {
            statusElement.style.display = 'block';
        }
    }

    dismissDemo() {
        const statusElement = document.getElementById('connectionStatus');
        if (statusElement) {
            statusElement.style.display = 'none';
        }
    }

    async retryConnection() {
        await this.checkApiConnection();
    }

    showDemoCredentials() {
        const demoAlert = `
            <div class="alert alert-info alert-dismissible fade show demo-credentials-alert" role="alert">
                <h6><i class="bi bi-info-circle me-2"></i>Demo Mode Active</h6>
                <p class="mb-2">The API server is not available. You can use these demo credentials:</p>
                <div class="demo-creds">
                    <strong>Admin:</strong> admin / admin123<br>
                    <strong>User:</strong> user / user123
                </div>
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `;
        
        // Insert at the top of the login form
        const loginCard = document.querySelector('.login-card');
        if (loginCard) {
            loginCard.insertAdjacentHTML('afterbegin', demoAlert);
        }
    }
}

// Create global instance immediately
window.connectionStatus = new ConnectionStatusManager();

// Initialize when DOM is loaded if not already done
document.addEventListener('DOMContentLoaded', () => {
    if (window.connectionStatus && !window.connectionStatus.initialized) {
        window.connectionStatus.init();
    }
    
    // Show demo credentials if in demo mode
    if (localStorage.getItem('demoMode') === 'true') {
        setTimeout(() => {
            if (window.connectionStatus) {
                window.connectionStatus.showDemoCredentials();
            }
        }, 1000);
    }
});
