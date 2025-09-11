class EmployeeManager {
    constructor() {
        this.currentPage = 1;
        this.pageSize = 10;
        this.searchTerm = '';
        this.departmentFilter = '';
        this.statusFilter = '';
        this.employees = [];
        this.departments = [];
        this.totalCount = 0;
        this.editingEmployeeId = null;
        
        this.initializeEventListeners();
        this.loadDepartments();
        this.loadEmployees();
    }

    initializeEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchTerm = e.target.value;
                this.currentPage = 1;
                this.loadEmployees();
            });
        }

        // Department filter
        const departmentFilter = document.getElementById('departmentFilter');
        if (departmentFilter) {
            departmentFilter.addEventListener('change', (e) => {
                this.departmentFilter = e.target.value;
                this.currentPage = 1;
                this.loadEmployees();
            });
        }

        // Status filter
        const statusFilter = document.getElementById('statusFilter');
        if (statusFilter) {
            statusFilter.addEventListener('change', (e) => {
                this.statusFilter = e.target.value;
                this.currentPage = 1;
                this.loadEmployees();
            });
        }

        // Add employee form
        const addEmployeeForm = document.getElementById('addEmployeeForm');
        if (addEmployeeForm) {
            addEmployeeForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveEmployee();
            });
        }

        // Edit employee form
        const editEmployeeForm = document.getElementById('editEmployeeForm');
        if (editEmployeeForm) {
            editEmployeeForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.updateEmployee();
            });
        }
    }

    async loadDepartments() {
        try {
            this.departments = await departmentService.getDepartments();
            this.renderDepartmentOptions();
        } catch (error) {
            console.error('Error loading departments:', error);
            this.departments = [];
        }
    }

    renderDepartmentOptions() {
        const selects = ['departmentId', 'editDepartmentId', 'departmentFilter'];
        
        selects.forEach(selectId => {
            const select = document.getElementById(selectId);
            if (select) {
                // Keep existing options for filter
                if (selectId === 'departmentFilter') {
                    select.innerHTML = '<option value="">All Departments</option>';
                } else {
                    select.innerHTML = '<option value="">Select Department</option>';
                }
                
                this.departments.forEach(dept => {
                    if (dept.isActive || selectId === 'departmentFilter') {
                        const option = document.createElement('option');
                        option.value = dept.id;
                        option.textContent = dept.name;
                        select.appendChild(option);
                    }
                });
            }
        });
    }

    async loadEmployees() {
        try {
            console.log('Loading employees...');
            this.showLoading(true);
            
            const result = await employeeService.getEmployees(
                this.currentPage, 
                this.pageSize, 
                this.searchTerm,
                this.departmentFilter,
                this.statusFilter
            );
            
            this.employees = result.employees || [];
            this.totalCount = result.totalCount || 0;
            
            console.log('Loaded employees:', this.employees.length);
            console.log('Total count:', this.totalCount);
            
            this.renderEmployees();
            this.renderPagination();
            this.updateStatistics();
            
        } catch (error) {
            console.error('Error loading employees:', error);
            this.showToast('Error loading employees: ' + error.message, 'error');
            
            // Set empty arrays as fallback
            this.employees = [];
            this.totalCount = 0;
            this.renderEmployees();
            this.renderPagination();
            this.updateStatistics();
        } finally {
            this.showLoading(false);
        }
    }

    renderEmployees() {
        const tbody = document.getElementById('employeesTableBody');
        if (!tbody) return;

        if (this.employees.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center py-4">
                        <div class="text-muted">
                            <i class="bi bi-inbox fs-1 d-block mb-2"></i>
                            No employees found
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.employees.map(employee => `
            <tr>
                <td>
                    <div class="d-flex align-items-center">
                        <div class="avatar-circle me-2">
                            ${employee.firstName.charAt(0)}${employee.lastName.charAt(0)}
                        </div>
                        <div>
                            <div class="fw-medium">${employee.firstName} ${employee.lastName}</div>
                            <small class="text-muted">${employee.email}</small>
                        </div>
                    </div>
                </td>
                <td>${employee.position || 'N/A'}</td>
                <td>${employee.departmentName || 'N/A'}</td>
                <td>$${this.formatCurrency(employee.salary)}</td>
                <td>${employee.hireDate ? new Date(employee.hireDate).toLocaleDateString() : 'N/A'}</td>
                <td>
                    <span class="badge ${employee.isActive ? 'bg-success' : 'bg-secondary'}">
                        <i class="bi ${employee.isActive ? 'bi-check-circle' : 'bi-pause-circle'}"></i>
                        ${employee.isActive ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>
                    <div class="btn-group" role="group">
                        <button type="button" class="btn btn-sm btn-outline-primary" 
                                onclick="employeeManager.editEmployee(${employee.id})" 
                                title="Edit Employee">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-outline-${employee.isActive ? 'warning' : 'success'}" 
                                onclick="employeeManager.toggleEmployeeStatus(${employee.id})" 
                                title="${employee.isActive ? 'Deactivate' : 'Activate'} Employee"
                                id="toggleBtn-${employee.id}">
                            <i class="bi bi-${employee.isActive ? 'pause' : 'play'}"></i>
                            <span class="btn-text">${employee.isActive ? 'Deactivate' : 'Activate'}</span>
                        </button>
                        <button type="button" class="btn btn-sm btn-outline-danger" 
                                onclick="employeeManager.deleteEmployee(${employee.id})" 
                                title="Delete Employee">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // FUNCIONALIDAD ORGANIZADA DEL BOTÓN TOGGLE
    async toggleEmployeeStatus(employeeId) {
        const button = document.getElementById(`toggleBtn-${employeeId}`);
        const originalContent = button ? button.innerHTML : '';
        
        try {
            // 1. Mostrar estado de carga
            this.setToggleButtonLoading(button, true);
            
            // 2. Llamar al servicio para cambiar el estado
            console.log(`Toggling status for employee ${employeeId}`);
            const result = await employeeService.toggleEmployeeStatus(employeeId);
            
            // 3. Mostrar mensaje de éxito
            this.showToast('Employee status updated successfully', 'success');
            
            // 4. Recargar la lista de empleados para reflejar el cambio
            await this.loadEmployees();
            
        } catch (error) {
            console.error('Error toggling employee status:', error);
            
            // 5. Restaurar botón en caso de error
            this.setToggleButtonLoading(button, false, originalContent);
            
            // 6. Mostrar mensaje de error
            this.showToast('Error updating employee status: ' + error.message, 'error');
        }
    }

    // Método auxiliar para manejar el estado visual del botón toggle
    setToggleButtonLoading(button, isLoading, originalContent = '') {
        if (!button) return;
        
        if (isLoading) {
            button.disabled = true;
            button.innerHTML = `
                <span class="spinner-border spinner-border-sm me-1" role="status"></span>
                <span class="btn-text">Processing...</span>
            `;
        } else {
            button.disabled = false;
            if (originalContent) {
                button.innerHTML = originalContent;
            }
        }
    }

    // Método para obtener el empleado actual y actualizar el botón
    updateToggleButton(employeeId, isActive) {
        const button = document.getElementById(`toggleBtn-${employeeId}`);
        if (!button) return;
        
        // Actualizar clases CSS
        button.className = `btn btn-sm btn-outline-${isActive ? 'warning' : 'success'}`;
        
        // Actualizar contenido
        button.innerHTML = `
            <i class="bi bi-${isActive ? 'pause' : 'play'}"></i>
            <span class="btn-text">${isActive ? 'Deactivate' : 'Activate'}</span>
        `;
        
        // Actualizar título
        button.title = `${isActive ? 'Deactivate' : 'Activate'} Employee`;
    }

    async editEmployee(id) {
        try {
            const employee = await employeeService.getEmployee(id);
            this.editingEmployeeId = id;
            
            // Fill edit form
            document.getElementById('editFirstName').value = employee.firstName || '';
            document.getElementById('editLastName').value = employee.lastName || '';
            document.getElementById('editEmail').value = employee.email || '';
            document.getElementById('editPosition').value = employee.position || '';
            document.getElementById('editDepartmentId').value = employee.departmentId || '';
            document.getElementById('editSalary').value = employee.salary || '';
            document.getElementById('editHireDate').value = employee.hireDate ? employee.hireDate.split('T')[0] : '';
            
            // Show edit modal
            const editModal = new bootstrap.Modal(document.getElementById('editEmployeeModal'));
            editModal.show();
            
        } catch (error) {
            console.error('Error loading employee for edit:', error);
            this.showToast('Error loading employee data: ' + error.message, 'error');
        }
    }

    async saveEmployee() {
        try {
            const formData = {
                firstName: document.getElementById('firstName').value,
                lastName: document.getElementById('lastName').value,
                email: document.getElementById('email').value,
                position: document.getElementById('position').value,
                departmentId: parseInt(document.getElementById('departmentId').value) || null,
                salary: parseFloat(document.getElementById('salary').value) || 0,
                hireDate: document.getElementById('hireDate').value || null
            };

            await employeeService.createEmployee(formData);
            this.showToast('Employee created successfully', 'success');
            
            // Reset form and close modal
            document.getElementById('addEmployeeForm').reset();
            const modal = bootstrap.Modal.getInstance(document.getElementById('addEmployeeModal'));
            if (modal) modal.hide();
            
            // Reload employees
            this.loadEmployees();
            
        } catch (error) {
            console.error('Error creating employee:', error);
            this.showToast('Error creating employee: ' + error.message, 'error');
        }
    }

    async updateEmployee() {
        try {
            const formData = {
                firstName: document.getElementById('editFirstName').value,
                lastName: document.getElementById('editLastName').value,
                email: document.getElementById('editEmail').value,
                position: document.getElementById('editPosition').value,
                departmentId: parseInt(document.getElementById('editDepartmentId').value) || null,
                salary: parseFloat(document.getElementById('editSalary').value) || 0,
                hireDate: document.getElementById('editHireDate').value || null
            };

            await employeeService.updateEmployee(this.editingEmployeeId, formData);
            this.showToast('Employee updated successfully', 'success');
            
            // Close modal and reload
            const modal = bootstrap.Modal.getInstance(document.getElementById('editEmployeeModal'));
            if (modal) modal.hide();
            
            this.loadEmployees();
            
        } catch (error) {
            console.error('Error updating employee:', error);
            this.showToast('Error updating employee: ' + error.message, 'error');
        }
    }

    async deleteEmployee(id) {
        if (!confirm('Are you sure you want to delete this employee? This action cannot be undone.')) {
            return;
        }

        try {
            await employeeService.deleteEmployee(id);
            this.showToast('Employee deleted successfully', 'success');
            this.loadEmployees();
        } catch (error) {
            console.error('Error deleting employee:', error);
            this.showToast('Error deleting employee: ' + error.message, 'error');
        }
    }

    renderPagination() {
        const paginationContainer = document.getElementById('employeesPagination');
        if (!paginationContainer) return;

        const totalPages = Math.ceil(this.totalCount / this.pageSize);
        
        if (totalPages <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }

        let paginationHTML = '<nav><ul class="pagination justify-content-center">';
        
        // Previous button
        paginationHTML += `
            <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
                <a class="page-link" href="#" onclick="employeeManager.goToPage(${this.currentPage - 1})">Previous</a>
            </li>
        `;
        
        // Page numbers
        const startPage = Math.max(1, this.currentPage - 2);
        const endPage = Math.min(totalPages, this.currentPage + 2);
        
        for (let i = startPage; i <= endPage; i++) {
            paginationHTML += `
                <li class="page-item ${i === this.currentPage ? 'active' : ''}">
                    <a class="page-link" href="#" onclick="employeeManager.goToPage(${i})">${i}</a>
                </li>
            `;
        }
        
        // Next button
        paginationHTML += `
            <li class="page-item ${this.currentPage === totalPages ? 'disabled' : ''}">
                <a class="page-link" href="#" onclick="employeeManager.goToPage(${this.currentPage + 1})">Next</a>
            </li>
        `;
        
        paginationHTML += '</ul></nav>';
        paginationContainer.innerHTML = paginationHTML;
    }

    goToPage(page) {
        const totalPages = Math.ceil(this.totalCount / this.pageSize);
        if (page >= 1 && page <= totalPages) {
            this.currentPage = page;
            this.loadEmployees();
        }
    }

    updateStatistics() {
        const totalElement = document.getElementById('totalEmployees');
        const activeElement = document.getElementById('activeEmployees');
        
        if (totalElement) {
            totalElement.textContent = this.totalCount;
        }
        
        if (activeElement) {
            const activeCount = this.employees.filter(emp => emp.isActive).length;
            activeElement.textContent = activeCount;
        }
    }

    formatCurrency(amount = 0) {
        if (isNaN(amount) || amount === null || amount === '') {
            return '0.00';
        }
        return amount.toFixed(2).replace(/(\d)(?=(\d{3})+\.)/g, '$1,');
    }

    showLoading(isLoading) {
        const loadingIndicator = document.getElementById('loadingIndicator');
        if (loadingIndicator) {
            loadingIndicator.style.display = isLoading ? 'block' : 'none';
        }
    }

    showToast(message, type = 'info') {
        // Create toast container if it doesn't exist
        let toastContainer = document.getElementById('toastContainer');
        if (!toastContainer) {
            toastContainer = document.createElement('div');
            toastContainer.id = 'toastContainer';
            toastContainer.className = 'toast-container position-fixed top-0 end-0 p-3';
            toastContainer.style.zIndex = '1055';
            document.body.appendChild(toastContainer);
        }
        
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
}

// Initialize employee manager
const employeeManager = new EmployeeManager();
