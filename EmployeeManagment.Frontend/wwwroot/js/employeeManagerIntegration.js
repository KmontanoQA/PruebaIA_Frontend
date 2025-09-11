/**
 * Integración del EmployeeToggleManager con el EmployeeManager existente
 * Este archivo modifica el employeeManager para usar la funcionalidad organizada del toggle
 */

// Esperar a que el DOM esté cargado y los servicios estén disponibles
document.addEventListener('DOMContentLoaded', function() {
    // Esperar un poco para asegurar que todos los scripts se hayan cargado
    setTimeout(function() {
        initializeEmployeeToggleIntegration();
    }, 100);
});

function initializeEmployeeToggleIntegration() {
    // Verificar que employeeManager existe
    if (typeof window.employeeManager === 'undefined') {
        console.log('employeeManager not found, trying to initialize...');
        
        // Si no existe, intentar crearlo
        if (typeof EmployeeManager !== 'undefined') {
            window.employeeManager = new EmployeeManager();
        } else {
            console.error('EmployeeManager class not available');
            return;
        }
    }

    // Verificar que EmployeeToggleManager existe
    if (typeof EmployeeToggleManager === 'undefined') {
        console.error('EmployeeToggleManager not available');
        return;
    }

    // Integrar el toggle manager
    if (window.employeeManager) {
        // Crear instancia del toggle manager
        window.employeeManager.toggleManager = new EmployeeToggleManager(window.employeeManager);
        
        // Sobrescribir el método toggleEmployeeStatus existente
        window.employeeManager.toggleEmployeeStatus = function(employeeId, event) {
            return this.toggleManager.toggleEmployeeStatus(employeeId, event);
        };

        // Mejorar el método renderEmployees para usar IDs únicos en los botones
        const originalRenderEmployees = window.employeeManager.renderEmployees;
        window.employeeManager.renderEmployees = function() {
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
                <tr id="employee-row-${employee.id}">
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
                        <span class="badge ${employee.isActive ? 'bg-success' : 'bg-secondary'}" id="status-badge-${employee.id}">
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
                            <button type="button" 
                                    class="btn btn-sm btn-outline-${employee.isActive ? 'warning' : 'success'}" 
                                    onclick="toggleEmployeeStatus(${employee.id}, event)" 
                                    title="${employee.isActive ? 'Deactivate' : 'Activate'} Employee"
                                    id="toggle-btn-${employee.id}">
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
        };

        // Agregar método para actualizar estadísticas después del toggle
        window.employeeManager.updateStatistics = function() {
            const totalElement = document.getElementById('totalEmployees');
            const activeElement = document.getElementById('activeEmployees');
            
            if (totalElement) {
                totalElement.textContent = this.totalCount;
            }
            
            if (activeElement) {
                const activeCount = this.employees.filter(emp => emp.isActive).length;
                activeElement.textContent = activeCount;
            }

            // Actualizar también las estadísticas del dashboard si existe
            if (window.dashboardManager && typeof window.dashboardManager.loadDashboardStats === 'function') {
                window.dashboardManager.loadDashboardStats();
            }
        };

        // Mejorar el método formatCurrency si no existe o es básico
        if (!window.employeeManager.formatCurrency || window.employeeManager.formatCurrency.toString().length < 100) {
            window.employeeManager.formatCurrency = function(amount = 0) {
                if (isNaN(amount) || amount === null || amount === '') {
                    return '0.00';
                }
                return new Intl.NumberFormat('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }).format(amount);
            };
        }

        console.log('Employee toggle integration completed successfully');
        
        // Disparar evento personalizado para notificar que la integración está lista
        window.dispatchEvent(new CustomEvent('employeeToggleReady', {
            detail: { employeeManager: window.employeeManager }
        }));
        
    } else {
        console.error('Could not integrate toggle functionality - employeeManager not available');
    }
}

// Función auxiliar para verificar el estado de la integración
window.checkEmployeeToggleIntegration = function() {
    const status = {
        employeeManagerExists: typeof window.employeeManager !== 'undefined',
        toggleManagerExists: window.employeeManager && typeof window.employeeManager.toggleManager !== 'undefined',
        toggleFunctionExists: typeof window.toggleEmployeeStatus === 'function',
        servicesAvailable: {
            employeeService: typeof window.employeeService !== 'undefined',
            userService: typeof window.userService !== 'undefined'
        }
    };
    
    console.log('Employee Toggle Integration Status:', status);
    return status;
};

// Agregar estilos CSS para el estado de carga del botón
const style = document.createElement('style');
style.textContent = `
    .btn-loading {
        position: relative;
        pointer-events: none;
    }
    
    .btn-loading .spinner-border-sm {
        width: 0.875rem;
        height: 0.875rem;
    }
    
    .avatar-circle {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: linear-gradient(45deg, #007bff, #0056b3);
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 0.75rem;
    }
`;
document.head.appendChild(style);
