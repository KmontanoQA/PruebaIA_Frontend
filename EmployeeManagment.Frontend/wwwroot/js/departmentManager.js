/**
 * Department Manager - Handles all department UI interactions and form management
 */
class DepartmentManager {
    constructor() {
        this.departments = [];
        this.filteredDepartments = [];
        this.currentDepartment = null;
        this.isEditing = false;
        
        // DOM elements
        this.departmentsTableBody = null;
        this.departmentModal = null;
        this.departmentForm = null;
        this.confirmDeleteModal = null;
        this.toast = null;
        
        // Bootstrap instances
        this.bsDepartmentModal = null;
        this.bsConfirmDeleteModal = null;
        this.bsToast = null;
    }

    // Initialize the department manager
    async init() {
        try {
            this.initializeElements();
            this.setupEventListeners();
            await this.loadDepartments();
            this.updateStatistics();
        } catch (error) {
            console.error('Failed to initialize department manager:', error);
            this.showToast('Error', 'Failed to initialize department management', 'error');
        }
    }

    // Initialize DOM elements and Bootstrap instances
    initializeElements() {
        this.departmentsTableBody = document.getElementById('departmentsTableBody');
        this.departmentModal = document.getElementById('departmentModal');
        this.departmentForm = document.getElementById('departmentForm');
        this.confirmDeleteModal = document.getElementById('confirmDeleteModal');
        this.toast = document.getElementById('toast');

        // Initialize Bootstrap instances
        this.bsDepartmentModal = new bootstrap.Modal(this.departmentModal);
        this.bsConfirmDeleteModal = new bootstrap.Modal(this.confirmDeleteModal);
        this.bsToast = new bootstrap.Toast(this.toast);
    }

    // Setup event listeners
    setupEventListeners() {
        // Form submission
        this.departmentForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleFormSubmit();
        });

        // Modal events
        this.departmentModal.addEventListener('hidden.bs.modal', () => {
            this.resetForm();
        });

        // Confirm delete button
        document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
            this.handleDelete();
        });
    }

    // Load departments from API
    async loadDepartments() {
        try {
            this.showLoading(true);
            this.departments = await departmentService.getDepartments();
            this.filteredDepartments = [...this.departments];
            this.renderDepartments();
            this.updateStatistics();
        } catch (error) {
            console.error('Failed to load departments:', error);
            this.showToast('Error', 'Failed to load departments: ' + error.message, 'error');
        } finally {
            this.showLoading(false);
        }
    }

    // Render departments table
    renderDepartments() {
        if (!this.departmentsTableBody) return;

        const tableContainer = document.getElementById('departmentsTableContainer');
        const noResults = document.getElementById('noResults');

        if (this.filteredDepartments.length === 0) {
            tableContainer.style.display = 'none';
            noResults.style.display = 'block';
            return;
        }

        tableContainer.style.display = 'block';
        noResults.style.display = 'none';

        this.departmentsTableBody.innerHTML = this.filteredDepartments.map(department => `
            <tr>
                <td>
                    <div class="d-flex align-items-center">
                        <div class="department-icon me-2">
                            <i class="bi bi-diagram-3 text-primary"></i>
                        </div>
                        <div>
                            <strong>${this.escapeHtml(department.name)}</strong>
                        </div>
                    </div>
                </td>
                <td>
                    <span class="text-muted">${department.description ? this.escapeHtml(department.description) : 'No description'}</span>
                </td>
                <td>
                    <span class="badge bg-info">${department.employeeCount || 0} employees</span>
                </td>
                <td>
                    <span class="badge ${department.isActive ? 'bg-success' : 'bg-secondary'}">
                        <i class="bi ${department.isActive ? 'bi-check-circle' : 'bi-pause-circle'}"></i>
                        ${department.isActive ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>
                    <small class="text-muted">${this.formatDate(department.createdAt)}</small>
                </td>
                <td>
                    <div class="btn-group" role="group">
                        <button type="button" class="btn btn-sm btn-outline-primary" 
                                onclick="departmentManager.openEditModal(${department.id})" 
                                title="Edit Department">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-outline-${department.isActive ? 'warning' : 'success'}" 
                                onclick="departmentManager.toggleStatus(${department.id})" 
                                title="${department.isActive ? 'Deactivate' : 'Activate'} Department">
                            <i class="bi ${department.isActive ? 'bi-pause' : 'bi-play'}"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-outline-danger" 
                                onclick="departmentManager.openDeleteModal(${department.id})" 
                                title="Delete Department">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // Filter departments based on search and status
    filterDepartments() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
        const statusFilter = document.getElementById('statusFilter').value;

        this.filteredDepartments = this.departments.filter(department => {
            // Search filter
            const matchesSearch = !searchTerm || 
                department.name.toLowerCase().includes(searchTerm) ||
                (department.description && department.description.toLowerCase().includes(searchTerm));

            // Status filter
            const matchesStatus = !statusFilter || 
                (statusFilter === 'active' && department.isActive) ||
                (statusFilter === 'inactive' && !department.isActive);

            return matchesSearch && matchesStatus;
        });

        this.renderDepartments();
    }

    // Clear all filters
    clearFilters() {
        document.getElementById('searchInput').value = '';
        document.getElementById('statusFilter').value = '';
        this.filteredDepartments = [...this.departments];
        this.renderDepartments();
    }

    // Open create modal
    openCreateModal() {
        this.isEditing = false;
        this.currentDepartment = null;
        
        document.getElementById('departmentModalTitle').innerHTML = '<i class="bi bi-plus-circle"></i> Add Department';
        document.getElementById('saveBtnText').textContent = 'Save Department';
        document.getElementById('statusField').style.display = 'none';
        
        this.resetForm();
        this.bsDepartmentModal.show();
    }

    // Open edit modal
    async openEditModal(departmentId) {
        try {
            this.isEditing = true;
            this.currentDepartment = await departmentService.getDepartmentById(departmentId);
            
            document.getElementById('departmentModalTitle').innerHTML = '<i class="bi bi-pencil"></i> Edit Department';
            document.getElementById('saveBtnText').textContent = 'Update Department';
            document.getElementById('statusField').style.display = 'block';
            
            this.populateForm(this.currentDepartment);
            this.bsDepartmentModal.show();
        } catch (error) {
            console.error('Failed to load department for editing:', error);
            this.showToast('Error', 'Failed to load department: ' + error.message, 'error');
        }
    }

    // Open delete confirmation modal
    openDeleteModal(departmentId) {
        const department = this.departments.find(d => d.id === departmentId);
        if (!department) return;

        document.getElementById('deleteConfirmName').textContent = department.name;
        document.getElementById('confirmDeleteBtn').onclick = () => this.handleDelete(departmentId);
        this.bsConfirmDeleteModal.show();
    }

    // Populate form with department data
    populateForm(department) {
        document.getElementById('departmentId').value = department.id;
        document.getElementById('departmentName').value = department.name;
        document.getElementById('departmentDescription').value = department.description || '';
        document.getElementById('departmentIsActive').checked = department.isActive;
        
        // Update character counter
        const descriptionCount = document.getElementById('descriptionCount');
        descriptionCount.textContent = (department.description || '').length;
    }

    // Reset form
    resetForm() {
        this.departmentForm.reset();
        this.departmentForm.classList.remove('was-validated');
        
        // Reset validation states
        const inputs = this.departmentForm.querySelectorAll('.form-control, .form-select');
        inputs.forEach(input => {
            input.classList.remove('is-valid', 'is-invalid');
        });
        
        // Reset character counter
        document.getElementById('descriptionCount').textContent = '0';
    }

    // Handle form submission
    async handleFormSubmit() {
        if (!this.validateForm()) {
            return;
        }

        const formData = new FormData(this.departmentForm);
        const departmentData = {
            name: formData.get('name').trim(),
            description: formData.get('description').trim() || null
        };

        // Add isActive for updates
        if (this.isEditing) {
            departmentData.isActive = formData.has('isActive');
        }

        try {
            this.setFormLoading(true);

            let result;
            if (this.isEditing) {
                result = await departmentService.updateDepartment(this.currentDepartment.id, departmentData);
                this.showToast('Success', 'Department updated successfully', 'success');
            } else {
                result = await departmentService.createDepartment(departmentData);
                this.showToast('Success', 'Department created successfully', 'success');
            }

            this.bsDepartmentModal.hide();
            await this.loadDepartments();
        } catch (error) {
            console.error('Failed to save department:', error);
            this.showToast('Error', error.message, 'error');
        } finally {
            this.setFormLoading(false);
        }
    }

    // Handle department deletion
    async handleDelete(departmentId) {
        if (!departmentId) return;

        try {
            await departmentService.deleteDepartment(departmentId);
            this.showToast('Success', 'Department deleted successfully', 'success');
            this.bsConfirmDeleteModal.hide();
            await this.loadDepartments();
        } catch (error) {
            console.error('Failed to delete department:', error);
            this.showToast('Error', error.message, 'error');
        }
    }

    // Toggle department status
    async toggleStatus(departmentId) {
        try {
            await departmentService.toggleDepartmentStatus(departmentId);
            this.showToast('Success', 'Department status updated successfully', 'success');
            await this.loadDepartments();
        } catch (error) {
            console.error('Failed to toggle department status:', error);
            this.showToast('Error', error.message, 'error');
        }
    }

    // Validate form
    validateForm() {
        const form = this.departmentForm;
        const isValid = form.checkValidity();
        
        form.classList.add('was-validated');
        
        // Additional custom validation
        const nameInput = document.getElementById('departmentName');
        const descriptionInput = document.getElementById('departmentDescription');
        
        // Check name length
        if (nameInput.value.trim().length === 0) {
            nameInput.setCustomValidity('Department name is required');
            nameInput.classList.add('is-invalid');
        } else if (nameInput.value.trim().length > 100) {
            nameInput.setCustomValidity('Department name cannot exceed 100 characters');
            nameInput.classList.add('is-invalid');
        } else {
            nameInput.setCustomValidity('');
            nameInput.classList.remove('is-invalid');
        }
        
        // Check description length
        if (descriptionInput.value.length > 500) {
            descriptionInput.setCustomValidity('Description cannot exceed 500 characters');
            descriptionInput.classList.add('is-invalid');
        } else {
            descriptionInput.setCustomValidity('');
            descriptionInput.classList.remove('is-invalid');
        }
        
        return isValid && nameInput.validity.valid && descriptionInput.validity.valid;
    }

    // Set form loading state
    setFormLoading(loading) {
        const submitBtn = document.getElementById('saveDepartmentBtn');
        const inputs = this.departmentForm.querySelectorAll('input, textarea, select, button');
        
        if (loading) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Saving...';
            inputs.forEach(input => input.disabled = true);
        } else {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<i class="bi bi-check-circle"></i> <span id="saveBtnText">${this.isEditing ? 'Update Department' : 'Save Department'}</span>`;
            inputs.forEach(input => input.disabled = false);
        }
    }

    // Show/hide loading spinner
    showLoading(show) {
        const spinner = document.getElementById('loadingSpinner');
        const tableContainer = document.getElementById('departmentsTableContainer');
        const noResults = document.getElementById('noResults');
        
        if (show) {
            spinner.style.display = 'block';
            tableContainer.style.display = 'none';
            noResults.style.display = 'none';
        } else {
            spinner.style.display = 'none';
        }
    }

    // Update statistics
    updateStatistics() {
        const total = this.departments.length;
        const active = this.departments.filter(d => d.isActive).length;
        const inactive = total - active;
        const totalEmployees = this.departments.reduce((sum, d) => sum + (d.employeeCount || 0), 0);
        
        // Animate counters
        this.animateCounter('totalDepartments', total);
        this.animateCounter('activeDepartments', active);
        this.animateCounter('inactiveDepartments', inactive);
        this.animateCounter('totalEmployees', totalEmployees);
    }

    // Animate counter
    animateCounter(elementId, targetValue) {
        const element = document.getElementById(elementId);
        if (!element) return;
        
        const startValue = parseInt(element.textContent) || 0;
        const duration = 1000;
        const startTime = performance.now();
        
        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const currentValue = Math.floor(startValue + (targetValue - startValue) * progress);
            element.textContent = currentValue;
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };
        
        requestAnimationFrame(animate);
    }

    // Show toast notification
    showToast(title, message, type = 'info') {
        const toastTitle = document.getElementById('toastTitle');
        const toastMessage = document.getElementById('toastMessage');
        const toastIcon = document.getElementById('toastIcon');
        
        toastTitle.textContent = title;
        toastMessage.textContent = message;
        
        // Set icon and color based on type
        toastIcon.className = `bi me-2 ${this.getToastIcon(type)} ${this.getToastColor(type)}`;
        
        this.bsToast.show();
    }

    // Get toast icon based on type
    getToastIcon(type) {
        switch (type) {
            case 'success': return 'bi-check-circle';
            case 'error': return 'bi-exclamation-circle';
            case 'warning': return 'bi-exclamation-triangle';
            default: return 'bi-info-circle';
        }
    }

    // Get toast color based on type
    getToastColor(type) {
        switch (type) {
            case 'success': return 'text-success';
            case 'error': return 'text-danger';
            case 'warning': return 'text-warning';
            default: return 'text-primary';
        }
    }

    // Utility function to escape HTML
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Format date
    formatDate(dateString) {
        if (!dateString) return 'N/A';
        
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
        } catch (error) {
            return 'Invalid Date';
        }
    }
}

// Create global instance
window.departmentManager = new DepartmentManager();
