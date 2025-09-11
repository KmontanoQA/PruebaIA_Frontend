/**
 * Employee Manager - Handles Employee Management UI and interactions
 */
class EmployeeManager {
    constructor() {
        this.currentPage = 1;
        this.pageSize = 10;
        this.searchTerm = '';
        this.departmentFilter = '';
        this.statusFilter = '';
        this.employees = []; // Initialize as empty array           
        this.departments = [];
        this.totalCount = 0;
        this.editingEmployeeId = null;
        
        this.initializeEventListeners();
        this.loadDepartments();
        this.loadEmployees();
    }

    initializeEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('employeeSearch');
        if (searchInput) {
            let searchTimeout;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    this.searchTerm = e.target.value;
                    this.currentPage = 1;
                    this.loadEmployees(); // No success message for search
                }, 300);
            });
        }

        // Filter functionality
        const departmentFilter = document.getElementById('departmentFilter');
        if (departmentFilter) {
            departmentFilter.addEventListener('change', (e) => {
                this.departmentFilter = e.target.value;
                this.currentPage = 1;
                this.loadEmployees(); // No success message for filter
            });
        }

        const statusFilter = document.getElementById('statusFilter');
        if (statusFilter) {
            statusFilter.addEventListener('change', (e) => {
                this.statusFilter = e.target.value;
                this.currentPage = 1;
                this.loadEmployees(); // No success message for filter
            });
        }

        // Add employee button
        const addEmployeeBtn = document.getElementById('addEmployeeBtn');
        if (addEmployeeBtn) {
            addEmployeeBtn.addEventListener('click', () => this.showEmployeeModal());
        }

        // Employee form submission
        const employeeForm = document.getElementById('employeeForm');
        if (employeeForm) {
            employeeForm.addEventListener('submit', (e) => this.handleEmployeeSubmit(e));
        }

        // Modal close events
        const employeeModal = document.getElementById('employeeModal');
        if (employeeModal) {
            employeeModal.addEventListener('hidden.bs.modal', () => this.resetForm());
        }

        // Refresh button
        const refreshBtn = document.getElementById('refreshEmployeesBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.hasShownSuccessMessage = false; // Reset flag for refresh
                this.shouldShowLoadMessages = true; // Allow messages for manual refresh
                this.loadEmployees(true); // Show success message on manual refresh
                // Disable messages again after refresh
                setTimeout(() => {
                    this.shouldShowLoadMessages = false;
                }, 3000);
            });
        }

        // Clear filters button
        const clearFiltersBtn = document.getElementById('clearFiltersBtn');
        if (clearFiltersBtn) {
            clearFiltersBtn.addEventListener('click', () => this.clearFilters());
        }
    }

    async loadDepartments() {
        try {
            console.log('Loading departments...');
            
            if (!departmentService) {
                console.error('departmentService not available');
                throw new Error('Department service not available');
            }
            
            this.departments = await departmentService.getDepartments();
            console.log('Departments loaded:', this.departments);
            this.populateDepartmentDropdowns();
        } catch (error) {
            console.error('Error loading departments:', error);
            this.showToast('Error loading departments: ' + error.message, 'error');
            
            // Use demo departments as fallback
            console.log('Using demo departments as fallback');
            this.departments = departmentService ? departmentService.getDemoDepartments() : [];
            console.log('Demo departments:', this.departments);
            this.populateDepartmentDropdowns();
        }
    }

    populateDepartmentDropdowns() {
        // Populate filter dropdown
        const departmentFilter = document.getElementById('departmentFilter');
        if (departmentFilter) {
            departmentFilter.innerHTML = '<option value="">All Departments</option>';
            this.departments.forEach(dept => {
                if (dept.isActive) {
                    departmentFilter.innerHTML += `<option value="${dept.id}">${dept.name}</option>`;
                }
            });
        }

        // Populate form dropdown
        const departmentSelect = document.getElementById('departmentId');
        if (departmentSelect) {
            departmentSelect.innerHTML = '<option value="">Select Department</option>';
            this.departments.forEach(dept => {
                if (dept.isActive) {
                    departmentSelect.innerHTML += `<option value="${dept.id}">${dept.name}</option>`;
                }
            });
        }
    }

    async loadEmployees(showLoadingSpinner = true, isRefresh = false) {
        try {
            if (!isRefresh) {
                console.log('Loading employees...');
            }
            
            if (showLoadingSpinner) {
                this.showLoading(true);
            }
            
            const result = await employeeService.getEmployees(
                this.currentPage, 
                this.pageSize, 
                this.searchTerm,
                this.departmentFilter,
                this.statusFilter
            );
            
            if (!isRefresh) {
                console.log('Employee service result:', result);
            }
            
            // Ensure employees is always an array
            this.employees = Array.isArray(result.employees) ? result.employees : [];
            this.totalCount = result.totalCount || 0;
            
            if (!isRefresh) {
                console.log('Processed employees:', this.employees.length);
                console.log('Total count:', this.totalCount);
            }
            
            this.renderEmployees();
            this.renderPagination();
            this.updateStatistics();
            
        } catch (error) {
            console.error('Error loading employees:', error);
            this.showToast('Error al cargar empleados: ' + error.message, 'error');
            
            // Set empty arrays as fallback
            this.employees = [];
            this.totalCount = 0;
            this.renderEmployees();
            this.renderPagination();
            this.updateStatistics();
        } finally {
            if (showLoadingSpinner) {
                this.showLoading(false);
            }
        }
    }

    renderEmployees() {
        const tbody = document.getElementById('employeesTableBody');
        if (!tbody) return;

        if (!Array.isArray(this.employees) || this.employees.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="9" class="text-center py-4">
                        <div class="text-muted">
                            <i class="bi bi-person-x fs-1"></i>
                            <p class="mt-2">No employees found</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.employees.map(employee => `
            <tr>
                <td>${employee.id}</td>
                <td>
                    <div class="d-flex align-items-center">
                        <div class="avatar-sm bg-primary text-white rounded-circle d-flex align-items-center justify-content-center me-2">
                            ${this.getInitials(employee.firstName, employee.lastName)}
                        </div>
                        <div>
                            <div class="fw-medium">${employee.firstName} ${employee.lastName}</div>
                            <small class="text-muted">${employee.documentNumber}</small>
                        </div>
                    </div>
                </td>
                <td>${employee.email}</td>
                <td>${employee.phone || 'N/A'}</td>
                <td>${employee.department ? employee.department.name : 'N/A'}</td>
                <td>$${this.formatCurrency(employee.salary)}</td>
                <td>
                    <small class="text-muted">
                        ${new Date(employee.hireDate).toLocaleDateString()}
                    </small>
                </td>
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
                                title="${employee.isActive ? 'Deactivate' : 'Activate'} Employee">
                            <i class="bi bi-${employee.isActive ? 'pause' : 'play'}"></i>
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

    renderPagination() {
        const paginationContainer = document.getElementById('employeesPagination');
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
                <a class="page-link" href="#" onclick="employeeManager.goToPage(${this.currentPage - 1})">Previous</a>
            </li>
        `;
        
        // Page numbers
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= this.currentPage - 2 && i <= this.currentPage + 2)) {
                paginationHTML += `
                    <li class="page-item ${i === this.currentPage ? 'active' : ''}">
                        <a class="page-link" href="#" onclick="employeeManager.goToPage(${i})">${i}</a>
                    </li>
                `;
            } else if (i === this.currentPage - 3 || i === this.currentPage + 3) {
                paginationHTML += '<li class="page-item disabled"><span class="page-link">...</span></li>';
            }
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
            this.loadEmployees(); // No success message for pagination
        }
    }

    showEmployeeModal(employee = null) {
        this.editingEmployeeId = employee ? employee.id : null;
        const modal = new bootstrap.Modal(document.getElementById('employeeModal'));
        
        // Update modal title
        const modalTitle = document.getElementById('employeeModalLabel');
        modalTitle.textContent = employee ? 'Edit Employee' : 'Add New Employee';
        
        // Fill form if editing
        if (employee) {
            document.getElementById('firstName').value = employee.firstName;
            document.getElementById('lastName').value = employee.lastName;
            document.getElementById('documentNumber').value = employee.documentNumber;
            document.getElementById('email').value = employee.email;
            document.getElementById('phone').value = employee.phone || '';
            document.getElementById('departmentId').value = employee.departmentId;
            document.getElementById('salary').value = employee.salary;
            document.getElementById('hireDate').value = employee.hireDate.split('T')[0];
            document.getElementById('isActive').checked = employee.isActive;
            document.getElementById('notes').value = employee.notes || '';
        } else {
            this.resetForm();
            // Set default hire date to today
            document.getElementById('hireDate').value = new Date().toISOString().split('T')[0];
        }
        
        modal.show();
    }

    createToastContainer() {
        const container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container position-fixed top-0 end-0 p-3';
        container.style.zIndex = '1055';
        document.body.appendChild(container);
        return container;
    }

    async handleEmployeeSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const employeeData = {
            firstName: formData.get('firstName'),
            lastName: formData.get('lastName'),
            documentNumber: formData.get('documentNumber'),
            email: formData.get('email'),
            phone: formData.get('phone') || null,
            departmentId: parseInt(formData.get('departmentId')),
            salary: parseFloat(formData.get('salary')),
            hireDate: formData.get('hireDate'),
            isActive: formData.get('isActive') === 'on',
            notes: formData.get('notes') || null
        };

        // Deshabilitar el botón de envío para evitar doble envío
        const submitButton = e.target.querySelector('button[type="submit"]');
        const originalButtonText = submitButton.innerHTML;
        submitButton.disabled = true;
        submitButton.innerHTML = '<i class="bi bi-hourglass-split"></i> Procesando...';

        try {
            this.showLoading(true);
            
            if (this.editingEmployeeId) {
                // Actualizar empleado existente
                await employeeService.updateEmployee(this.editingEmployeeId, employeeData);
                
                // Mostrar mensaje de éxito específico para modificación
                this.showToast(`Empleado ${employeeData.firstName} ${employeeData.lastName} modificado exitosamente`, 'success');
                
                console.log(`Employee ${this.editingEmployeeId} updated successfully`);
            } else {
                // Crear nuevo empleado
                await employeeService.createEmployee(employeeData);
                
                // Mostrar mensaje de éxito específico para creación
                this.showToast(`Empleado ${employeeData.firstName} ${employeeData.lastName} creado exitosamente`, 'success');
                
                console.log('New employee created successfully');
            }
            
            // Cerrar el modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('employeeModal'));
            modal.hide();
            
            // Refrescar la tabla de datos
            await this.loadEmployees(false, true); // Sin loading spinner, es un refresh
            
            // Resaltar el empleado modificado si fue una edición
            if (this.editingEmployeeId) {
                this.highlightUpdatedEmployee(this.editingEmployeeId);
            }
            
        } catch (error) {
            console.error('Error saving employee:', error);
            
            // Mostrar mensaje de error específico
            const action = this.editingEmployeeId ? 'modificar' : 'crear';
            this.showToast(`Error al ${action} el empleado: ${error.message}`, 'error');
            
        } finally {
            // Restaurar el botón independientemente del resultado
            submitButton.disabled = false;
            submitButton.innerHTML = originalButtonText;
            this.showLoading(false);
        }
    }

    async editEmployee(employeeId) {
        try {
            const employee = await employeeService.getEmployee(employeeId);
            this.showEmployeeModal(employee);
        } catch (error) {
            console.error('Error loading employee:', error);
            this.showToast('Error loading employee: ' + error.message, 'error');
        }
    }

    async toggleStatus(employeeId) {
        try {
            await employeeService.toggleEmployeeStatus(employeeId);
            this.showToast('Employee status updated successfully', 'success');
            this.loadEmployees();
        } catch (error) {
            console.error('Error toggling employee status:', error);
            this.showToast('Error updating employee status: ' + error.message, 'error');
        }
    }

    async toggleEmployeeStatus(employeeId) {
        try {
            // Mostrar feedback visual inmediato
            const button = event?.target?.closest('button');
            const originalContent = button?.innerHTML;
            
            if (button) {
                button.disabled = true;
                button.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span>';
            }
            
            console.log(`Toggling status for employee ${employeeId}`);
            
            await employeeService.toggleEmployeeStatus(employeeId);
            this.showToast('Estado del empleado actualizado exitosamente', 'success');
            
            // Recargar empleados sin loading spinner
            await this.loadEmployees(false, true);
            
        } catch (error) {
            console.error('Error toggling employee status:', error);
            this.showToast('Error al actualizar el estado del empleado: ' + error.message, 'error');
            
            // Restaurar botón en caso de error
            if (button && originalContent) {
                button.disabled = false;
                button.innerHTML = originalContent;
            }
        }
    }

    async deleteEmployee(employeeId) {
        const employee = this.employees.find(emp => emp.id === employeeId);
        if (!employee) return;

        if (confirm(`Are you sure you want to delete employee "${employee.firstName} ${employee.lastName}"? This action cannot be undone.`)) {
            try {
                await employeeService.deleteEmployee(employeeId);
                this.showToast('Employee deleted successfully', 'success');
                this.loadEmployees(); // No success message for delete
            } catch (error) {
                console.error('Error deleting employee:', error);
                this.showToast('Error deleting employee: ' + error.message, 'error');
            }
        }
    }

    clearFilters() {
        this.searchTerm = '';
        this.departmentFilter = '';
        this.statusFilter = '';
        this.currentPage = 1;
        
        document.getElementById('employeeSearch').value = '';
        document.getElementById('departmentFilter').value = '';
        document.getElementById('statusFilter').value = '';
        
        this.loadEmployees(); // No success message for clear filters
    }

    async updateStatistics() {
        // For demo mode or when we have limited data, calculate from current employees
        const totalEmployees = this.totalCount;
        
        // If we're in demo mode or have all data loaded, calculate accurate statistics
        if (this.employees.length > 0) {
            // For small datasets, get all employees to calculate accurate statistics
            if (this.totalCount <= 20) {
                try {
                    const allEmployeesResult = await employeeService.getEmployees(1, this.totalCount || 100, '', '', '');
                    const allEmployees = allEmployeesResult.employees || this.employees;
                    
                    const activeEmployees = allEmployees.filter(emp => emp.isActive).length;
                    const inactiveEmployees = allEmployees.filter(emp => !emp.isActive).length;
                    const avgSalary = allEmployees.length > 0 
                        ? allEmployees.reduce((sum, emp) => sum + emp.salary, 0) / allEmployees.length 
                        : 0;

                    this.updateStatisticsDisplay(totalEmployees, activeEmployees, inactiveEmployees, avgSalary);
                } catch (error) {
                    console.warn('Could not load all employees for statistics, using current page data');
                    this.updateStatisticsFromCurrentPage();
                }
            } else {
                // For larger datasets, use current page data
                this.updateStatisticsFromCurrentPage();
            }
        } else {
            // No employees loaded
            this.updateStatisticsDisplay(0, 0, 0, 0);
        }
    }

    updateStatisticsFromCurrentPage() {
        const totalEmployees = this.totalCount;
        const activeEmployees = Array.isArray(this.employees) 
            ? this.employees.filter(emp => emp.isActive).length 
            : 0;
        const inactiveEmployees = Array.isArray(this.employees) 
            ? this.employees.filter(emp => !emp.isActive).length 
            : 0;
        
        // Calculate average salary from current page
        const avgSalary = Array.isArray(this.employees) && this.employees.length > 0 
            ? this.employees.reduce((sum, emp) => sum + emp.salary, 0) / this.employees.length 
            : 0;

        this.updateStatisticsDisplay(totalEmployees, activeEmployees, inactiveEmployees, avgSalary);
    }

    updateStatisticsDisplay(total, active, inactive, avgSalary) {
        const totalElement = document.getElementById('totalEmployeesCount');
        const activeElement = document.getElementById('activeEmployeesCount');
        const inactiveElement = document.getElementById('inactiveEmployeesCount');
        const avgSalaryElement = document.getElementById('avgSalaryCount');

        if (totalElement) totalElement.textContent = total;
        if (activeElement) activeElement.textContent = active;
        if (inactiveElement) inactiveElement.textContent = inactive;
        if (avgSalaryElement) avgSalaryElement.textContent = '$' + this.formatCurrency(avgSalary);
    }

    resetForm() {
        const form = document.getElementById('employeeForm');
        if (form) {
            form.reset();
        }
        this.editingEmployeeId = null;
    }

    getInitials(firstName, lastName) {
        const first = firstName ? firstName.charAt(0) : '';
        const last = lastName ? lastName.charAt(0) : '';
        return (first + last).toUpperCase();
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
        // Create toast element
        const toastContainer = document.getElementById('toastContainer') || this.createToastContainer();
        
        const toastId = 'toast-' + Date.now();
        
        // Determinar el icono según el tipo
        let icon = 'bi-info-circle';
        let bgClass = 'bg-primary';
        let title = 'Información';
        
        switch(type) {
            case 'success':
                icon = 'bi-check-circle-fill';
                bgClass = 'bg-success';
                title = 'Éxito';
                break;
            case 'error':
                icon = 'bi-exclamation-triangle-fill';
                bgClass = 'bg-danger';
                title = 'Error';
                break;
            case 'warning':
                icon = 'bi-exclamation-circle-fill';
                bgClass = 'bg-warning text-dark';
                title = 'Advertencia';
                break;
        }
        
        const toastHTML = `
            <div id="${toastId}" class="toast ${bgClass} text-white border-0" role="alert" aria-live="assertive" aria-atomic="true">
                <div class="toast-header ${bgClass} text-white border-0">
                    <i class="bi ${icon} me-2"></i>
                    <strong class="me-auto">${title}</strong>
                    <small class="text-white-50">${new Date().toLocaleTimeString()}</small>
                    <button type="button" class="btn-close btn-close-white ms-2" data-bs-dismiss="toast" aria-label="Close"></button>
                </div>
                <div class="toast-body">
                    ${message}
                </div>
            </div>
        `;
        
        toastContainer.insertAdjacentHTML('beforeend', toastHTML);
        
        const toastElement = document.getElementById(toastId);
        const toast = new bootstrap.Toast(toastElement, {
            autohide: true,
            delay: type === 'success' ? 4000 : 6000 // Los mensajes de éxito se ocultan más rápido
        });
        
        toast.show();
        
        // Remove toast element after it's hidden
        toastElement.addEventListener('hidden.bs.toast', () => {
            toastElement.remove();
        });
    }

    highlightUpdatedEmployee(employeeId) {
        // Esperar un poco para que la tabla se actualice
        setTimeout(() => {
            const rows = document.querySelectorAll('#employeesTableBody tr');
            rows.forEach(row => {
                const firstCell = row.querySelector('td');
                if (firstCell && firstCell.textContent.trim() === employeeId.toString()) {
                    row.classList.add('table-row-updated');
                    
                    // Remover la clase después de la animación
                    setTimeout(() => {
                        row.classList.remove('table-row-updated');
                    }, 3000);
                    
                    // Scroll hacia la fila si es necesario
                    row.scrollIntoView({ 
                        behavior: 'smooth', 
                        block: 'center' 
                    });
                }
            });
        }, 100);
    }
}

// Create global instance - make sure it's available globally
window.employeeManager = new EmployeeManager();
