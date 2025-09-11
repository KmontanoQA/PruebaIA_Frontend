/**
 * Funcionalidad organizada del botón toggle para empleados
 * Maneja activar/desactivar empleados con integración completa a la base de datos
 */

class EmployeeToggleManager {
    constructor(employeeManager) {
        this.employeeManager = employeeManager;
        this.isProcessing = new Set(); // Track which employees are being processed
    }

    /**
     * Método principal para alternar el estado activo/inactivo del empleado
     * @param {number} employeeId - ID del empleado
     * @param {Event} event - Evento del click (opcional)
     */
    async toggleEmployeeStatus(employeeId, event = null) {
        // Prevenir múltiples clicks simultáneos
        if (this.isProcessing.has(employeeId)) {
            console.log(`Toggle already in progress for employee ${employeeId}`);
            return;
        }

        const button = event?.target?.closest('button') || document.querySelector(`[onclick*="toggleEmployeeStatus(${employeeId})"]`);
        const originalContent = button?.innerHTML || '';
        
        try {
            // Marcar como procesando
            this.isProcessing.add(employeeId);
            
            // 1. Mostrar estado de carga visual
            this.setButtonLoadingState(button, true);
            
            // 2. Obtener estado actual del empleado
            const currentEmployee = this.getCurrentEmployeeData(employeeId);
            const currentStatus = currentEmployee?.isActive;
            
            console.log(`Toggling employee ${employeeId} from ${currentStatus ? 'Active' : 'Inactive'} to ${!currentStatus ? 'Active' : 'Inactive'}`);
            
            // 3. Llamar al servicio para cambiar el estado en la base de datos
            const result = await employeeService.toggleEmployeeStatus(employeeId);
            
            // 4. Verificar que el cambio fue exitoso
            if (result && result.success !== false) {
                // 5. Actualizar el estado local inmediatamente para mejor UX
                this.updateLocalEmployeeStatus(employeeId, !currentStatus);
                
                // 6. Mostrar mensaje de éxito
                const newStatus = !currentStatus ? 'activated' : 'deactivated';
                this.employeeManager.showToast(`Employee ${newStatus} successfully`, 'success');
                
                // 7. Recargar la lista completa para sincronizar con la base de datos
                await this.employeeManager.loadEmployees();
                
                console.log(`Employee ${employeeId} status updated successfully in database`);
            } else {
                throw new Error('Toggle operation failed');
            }
            
        } catch (error) {
            console.error('Error toggling employee status:', error);
            
            // Restaurar botón en caso de error
            this.setButtonLoadingState(button, false, originalContent);
            
            // Mostrar mensaje de error específico
            let errorMessage = 'Error updating employee status';
            if (error.message.includes('404')) {
                errorMessage = 'Employee not found';
            } else if (error.message.includes('403')) {
                errorMessage = 'You do not have permission to modify this employee';
            } else if (error.message.includes('network') || error.message.includes('fetch')) {
                errorMessage = 'Network error. Please check your connection';
            }
            
            this.employeeManager.showToast(errorMessage + ': ' + error.message, 'error');
            
        } finally {
            // Remover del conjunto de procesamiento
            this.isProcessing.delete(employeeId);
        }
    }

    /**
     * Establece el estado visual del botón (cargando o normal)
     */
    setButtonLoadingState(button, isLoading, originalContent = '') {
        if (!button) return;
        
        if (isLoading) {
            button.disabled = true;
            button.innerHTML = `
                <span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                <span class="visually-hidden">Processing...</span>
                Processing...
            `;
            button.classList.add('btn-loading');
        } else {
            button.disabled = false;
            button.classList.remove('btn-loading');
            if (originalContent) {
                button.innerHTML = originalContent;
            }
        }
    }

    /**
     * Obtiene los datos actuales del empleado desde la lista local
     */
    getCurrentEmployeeData(employeeId) {
        if (!this.employeeManager.employees) return null;
        return this.employeeManager.employees.find(emp => emp.id === employeeId);
    }

    /**
     * Actualiza el estado local del empleado para UX inmediata
     */
    updateLocalEmployeeStatus(employeeId, newStatus) {
        if (!this.employeeManager.employees) return;
        
        const employee = this.employeeManager.employees.find(emp => emp.id === employeeId);
        if (employee) {
            employee.isActive = newStatus;
            
            // Actualizar el botón inmediatamente
            this.updateToggleButtonAppearance(employeeId, newStatus);
            
            // Actualizar estadísticas
            this.employeeManager.updateStatistics();
        }
    }

    /**
     * Actualiza la apariencia del botón toggle basado en el nuevo estado
     */
    updateToggleButtonAppearance(employeeId, isActive) {
        const button = document.querySelector(`[onclick*="toggleEmployeeStatus(${employeeId})"]`);
        if (!button) return;
        
        // Actualizar clases CSS
        button.className = `btn btn-sm btn-outline-${isActive ? 'warning' : 'success'}`;
        
        // Actualizar contenido del botón
        button.innerHTML = `<i class="bi bi-${isActive ? 'pause' : 'play'}"></i>`;
        
        // Actualizar tooltip
        button.title = `${isActive ? 'Deactivate' : 'Activate'} Employee`;
        
        // Actualizar badge de estado en la misma fila
        const row = button.closest('tr');
        if (row) {
            const statusBadge = row.querySelector('.badge');
            if (statusBadge) {
                statusBadge.className = `badge ${isActive ? 'bg-success' : 'bg-secondary'}`;
                statusBadge.innerHTML = `
                    <i class="bi ${isActive ? 'bi-check-circle' : 'bi-pause-circle'}"></i>
                    ${isActive ? 'Active' : 'Inactive'}
                `;
            }
        }
    }

    /**
     * Valida si el empleado puede ser modificado
     */
    canToggleEmployee(employeeId) {
        const employee = this.getCurrentEmployeeData(employeeId);
        if (!employee) {
            console.warn(`Employee ${employeeId} not found in local data`);
            return false;
        }
        
        // Aquí se pueden agregar más validaciones de negocio
        // Por ejemplo: verificar permisos, estado del departamento, etc.
        
        return true;
    }

    /**
     * Método para toggle masivo (futuro)
     */
    async toggleMultipleEmployees(employeeIds, targetStatus) {
        const results = [];
        
        for (const employeeId of employeeIds) {
            try {
                const currentEmployee = this.getCurrentEmployeeData(employeeId);
                if (currentEmployee && currentEmployee.isActive !== targetStatus) {
                    await this.toggleEmployeeStatus(employeeId);
                    results.push({ employeeId, success: true });
                }
            } catch (error) {
                results.push({ employeeId, success: false, error: error.message });
            }
        }
        
        return results;
    }
}

// Función global para mantener compatibilidad con el HTML existente
window.toggleEmployeeStatus = function(employeeId, event) {
    if (window.employeeManager && window.employeeManager.toggleManager) {
        return window.employeeManager.toggleManager.toggleEmployeeStatus(employeeId, event);
    } else {
        console.error('EmployeeToggleManager not initialized');
    }
};

// Exportar para uso en módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EmployeeToggleManager;
}
