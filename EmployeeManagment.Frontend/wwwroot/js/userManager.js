/**
 * User Manager - Handles User Management UI and interactions
 */
class UserManager {
    constructor() {
        this.currentPage = 1;
        this.pageSize = 10;
        this.searchTerm = '';
        this.users = [];
        this.totalCount = 0;
        this.editingUserId = null;
        
        this.initializeEventListeners();
        this.loadUsers();
    }

    initializeEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('userSearch');
        if (searchInput) {
            let searchTimeout;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    this.searchTerm = e.target.value;
                    this.currentPage = 1;
                    this.loadUsers();
                }, 300);
            });
        }

        // Add user button
        const addUserBtn = document.getElementById('addUserBtn');
        if (addUserBtn) {
            addUserBtn.addEventListener('click', () => this.showUserModal());
        }

        // User form submission
        const userForm = document.getElementById('userForm');
        if (userForm) {
            userForm.addEventListener('submit', (e) => this.handleUserSubmit(e));
        }

        // Modal close events
        const userModal = document.getElementById('userModal');
        if (userModal) {
            userModal.addEventListener('hidden.bs.modal', () => this.resetForm());
        }

        // Refresh button
        const refreshBtn = document.getElementById('refreshUsersBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.loadUsers());
        }
    }

    async loadUsers() {
        try {
            this.showLoading(true);
            
            const result = await userService.getUsers(this.currentPage, this.pageSize, this.searchTerm);
            this.users = result.users;
            this.totalCount = result.totalCount;
            
            this.renderUsers();
            this.renderPagination();
            
        } catch (error) {
            console.error('Error loading users:', error);
            this.showToast('Error loading users: ' + error.message, 'error');
        } finally {
            this.showLoading(false);
        }
    }

    renderUsers() {
        const tbody = document.getElementById('usersTableBody');
        if (!tbody) return;

        if (this.users.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center py-4">
                        <div class="text-muted">
                            <i class="bi bi-person-x fs-1"></i>
                            <p class="mt-2">No users found</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.users.map(user => `
            <tr>
                <td>${user.id}</td>
                <td>
                    <div class="d-flex align-items-center">
                        <div class="avatar-sm bg-primary text-white rounded-circle d-flex align-items-center justify-content-center me-2">
                            ${this.getInitials(user.firstName, user.lastName, user.username)}
                        </div>
                        <div>
                            <div class="fw-medium">${user.username}</div>
                            ${user.firstName || user.lastName ? 
                                `<small class="text-muted">${(user.firstName || '') + ' ' + (user.lastName || '')}</small>` : 
                                ''
                            }
                        </div>
                    </div>
                </td>
                <td>${user.email}</td>
                <td>
                    <span class="badge ${user.isActive ? 'bg-success' : 'bg-secondary'}">
                        ${user.isActive ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>
                    <small class="text-muted">
                        ${user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                    </small>
                </td>
                <td>
                    <small class="text-muted">
                        ${user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : 'Never'}
                    </small>
                </td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="userManager.editUser(${user.id})" title="Edit">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-outline-${user.isActive ? 'warning' : 'success'}" 
                                onclick="userManager.toggleUserStatus(${user.id})" 
                                title="${user.isActive ? 'Deactivate' : 'Activate'}">
                            <i class="bi bi-${user.isActive ? 'pause' : 'play'}"></i>
                        </button>
                        <button class="btn btn-outline-danger" onclick="userManager.deleteUser(${user.id})" title="Delete">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    renderPagination() {
        const paginationContainer = document.getElementById('usersPagination');
        if (!paginationContainer) return;

        const totalPages = Math.ceil(this.totalCount / this.pageSize);
        
        if (totalPages <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }

        let paginationHTML = '<nav><ul class="pagination pagination-sm justify-content-center">';
        
        // Previous button
        paginationHTML += `
            <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
                <a class="page-link" href="#" onclick="userManager.goToPage(${this.currentPage - 1})">Previous</a>
            </li>
        `;
        
        // Page numbers
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= this.currentPage - 2 && i <= this.currentPage + 2)) {
                paginationHTML += `
                    <li class="page-item ${i === this.currentPage ? 'active' : ''}">
                        <a class="page-link" href="#" onclick="userManager.goToPage(${i})">${i}</a>
                    </li>
                `;
            } else if (i === this.currentPage - 3 || i === this.currentPage + 3) {
                paginationHTML += '<li class="page-item disabled"><span class="page-link">...</span></li>';
            }
        }
        
        // Next button
        paginationHTML += `
            <li class="page-item ${this.currentPage === totalPages ? 'disabled' : ''}">
                <a class="page-link" href="#" onclick="userManager.goToPage(${this.currentPage + 1})">Next</a>
            </li>
        `;
        
        paginationHTML += '</ul></nav>';
        paginationContainer.innerHTML = paginationHTML;
    }

    goToPage(page) {
        const totalPages = Math.ceil(this.totalCount / this.pageSize);
        if (page >= 1 && page <= totalPages) {
            this.currentPage = page;
            this.loadUsers();
        }
    }

    showUserModal(user = null) {
        this.editingUserId = user ? user.id : null;
        const modal = new bootstrap.Modal(document.getElementById('userModal'));
        
        // Update modal title
        const modalTitle = document.getElementById('userModalLabel');
        modalTitle.textContent = user ? 'Edit User' : 'Add New User';
        
        // Fill form if editing
        if (user) {
            document.getElementById('username').value = user.username;
            document.getElementById('email').value = user.email;
            document.getElementById('firstName').value = user.firstName || '';
            document.getElementById('lastName').value = user.lastName || '';
            document.getElementById('isActive').checked = user.isActive;
            
            // Hide password field when editing
            const passwordGroup = document.getElementById('passwordGroup');
            passwordGroup.style.display = 'none';
        } else {
            this.resetForm();
            // Show password field when adding
            const passwordGroup = document.getElementById('passwordGroup');
            passwordGroup.style.display = 'block';
        }
        
        modal.show();
    }

    async handleUserSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const userData = {
            username: formData.get('username'),
            email: formData.get('email'),
            firstName: formData.get('firstName') || null,
            lastName: formData.get('lastName') || null,
            isActive: formData.get('isActive') === 'on'
        };

        // Add password for new users
        if (!this.editingUserId) {
            userData.password = formData.get('password');
        }

        try {
            this.showLoading(true);
            
            if (this.editingUserId) {
                await userService.updateUser(this.editingUserId, userData);
                this.showToast('User updated successfully', 'success');
            } else {
                await userService.createUser(userData);
                this.showToast('User created successfully', 'success');
            }
            
            const modal = bootstrap.Modal.getInstance(document.getElementById('userModal'));
            modal.hide();
            
            this.loadUsers();
            
        } catch (error) {
            console.error('Error saving user:', error);
            this.showToast('Error saving user: ' + error.message, 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async editUser(userId) {
        const user = this.users.find(u => u.id === userId);
        if (user) {
            this.showUserModal(user);
        }
    }

    async toggleUserStatus(userId) {
        try {
            await userService.toggleUserStatus(userId);
            this.showToast('User status updated successfully', 'success');
            this.loadUsers();
        } catch (error) {
            console.error('Error toggling user status:', error);
            this.showToast('Error updating user status: ' + error.message, 'error');
        }
    }

    async deleteUser(userId) {
        const user = this.users.find(u => u.id === userId);
        if (!user) return;

        if (confirm(`Are you sure you want to delete user "${user.username}"? This action cannot be undone.`)) {
            try {
                await userService.deleteUser(userId);
                this.showToast('User deleted successfully', 'success');
                this.loadUsers();
            } catch (error) {
                console.error('Error deleting user:', error);
                this.showToast('Error deleting user: ' + error.message, 'error');
            }
        }
    }

    resetForm() {
        const form = document.getElementById('userForm');
        if (form) {
            form.reset();
        }
        this.editingUserId = null;
    }

    getInitials(firstName, lastName, username) {
        if (firstName && lastName) {
            return (firstName.charAt(0) + lastName.charAt(0)).toUpperCase();
        } else if (firstName) {
            return firstName.charAt(0).toUpperCase();
        } else if (lastName) {
            return lastName.charAt(0).toUpperCase();
        } else {
            return username.charAt(0).toUpperCase();
        }
    }

    showLoading(show) {
        const loadingElement = document.getElementById('usersLoading');
        const tableElement = document.getElementById('usersTable');
        
        if (loadingElement && tableElement) {
            loadingElement.style.display = show ? 'block' : 'none';
            tableElement.style.display = show ? 'none' : 'table';
        }
    }

    showToast(message, type = 'info') {
        // Create toast element
        const toastContainer = document.getElementById('toastContainer') || this.createToastContainer();
        
        const toastId = 'toast-' + Date.now();
        const toastHTML = `
            <div id="${toastId}" class="toast align-items-center text-white bg-${type === 'error' ? 'danger' : type === 'success' ? 'success' : 'primary'} border-0" role="alert">
                <div class="d-flex">
                    <div class="toast-body">
                        ${message}
                    </div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
                </div>
            </div>
        `;
        
        toastContainer.insertAdjacentHTML('beforeend', toastHTML);
        
        const toastElement = document.getElementById(toastId);
        const toast = new bootstrap.Toast(toastElement);
        toast.show();
        
        // Remove toast element after it's hidden
        toastElement.addEventListener('hidden.bs.toast', () => {
            toastElement.remove();
        });
    }

    createToastContainer() {
        const container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container position-fixed top-0 end-0 p-3';
        container.style.zIndex = '1055';
        document.body.appendChild(container);
        return container;
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('usersTableBody')) {
        window.userManager = new UserManager();
    }
});
