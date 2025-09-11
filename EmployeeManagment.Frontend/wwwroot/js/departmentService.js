/**
 * Department Service - Handles all Department-related API calls
 */
class DepartmentService {
    constructor() {
        this.baseUrl = API_CONFIG.BACKEND.BASE_URL;
        this.endpoints = API_CONFIG.ENDPOINTS.DEPARTMENTS;
    }

    // Get all departments
    async getDepartments() {
        try {
            const response = await fetch(`${this.baseUrl}${this.endpoints.BASE}`, {
                headers: userService.getHeaders()
            });

            if (!response.ok) {
                throw new Error('Failed to fetch departments');
            }

            return await response.json();
        } catch (error) {
            console.error('Get departments error:', error);
            
            // Return demo data if API is unavailable
            if (error.message.includes('Failed to fetch') || userService.demoMode) {
                return this.getDemoDepartments();
            }
            
            throw error;
        }
    }

    // Get active departments for dropdowns
    async getActiveDepartments() {
        try {
            const departments = await this.getDepartments();
            return departments.filter(dept => dept.isActive);
        } catch (error) {
            return this.getDemoDepartments().filter(dept => dept.isActive);
        }
    }

    // Get department by ID
    async getDepartmentById(id) {
        try {
            const response = await fetch(`${this.baseUrl}${this.endpoints.BASE}/${id}`, {
                headers: userService.getHeaders()
            });

            if (!response.ok) {
                if (response.status === 404) {
                    throw new Error('Department not found');
                }
                throw new Error('Failed to fetch department');
            }

            return await response.json();
        } catch (error) {
            console.error('Get department by ID error:', error);
            
            // Return demo data if API is unavailable
            if (error.message.includes('Failed to fetch') || userService.demoMode) {
                const demoDept = this.getDemoDepartments().find(d => d.id === parseInt(id));
                if (!demoDept) {
                    throw new Error('Department not found');
                }
                return demoDept;
            }
            
            throw error;
        }
    }

    // Create new department
    async createDepartment(departmentData) {
        try {
            const response = await fetch(`${this.baseUrl}${this.endpoints.BASE}`, {
                method: 'POST',
                headers: {
                    ...userService.getHeaders(),
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(departmentData)
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                if (response.status === 409) {
                    throw new Error(errorData.message || 'Department with the same name already exists');
                }
                if (response.status === 400) {
                    throw new Error(errorData.message || 'Invalid department data');
                }
                throw new Error('Failed to create department');
            }

            return await response.json();
        } catch (error) {
            console.error('Create department error:', error);
            
            // Return demo response if API is unavailable
            if (error.message.includes('Failed to fetch') || userService.demoMode) {
                return {
                    id: Math.floor(Math.random() * 1000) + 100,
                    name: departmentData.name,
                    description: departmentData.description,
                    isActive: true,
                    createdAt: new Date().toISOString(),
                    employeeCount: 0
                };
            }
            
            throw error;
        }
    }

    // Update department
    async updateDepartment(id, departmentData) {
        try {
            const response = await fetch(`${this.baseUrl}${this.endpoints.BASE}/${id}`, {
                method: 'PUT',
                headers: {
                    ...userService.getHeaders(),
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(departmentData)
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                if (response.status === 404) {
                    throw new Error('Department not found');
                }
                if (response.status === 409) {
                    throw new Error(errorData.message || 'Department with the same name already exists');
                }
                if (response.status === 400) {
                    throw new Error(errorData.message || 'Invalid department data');
                }
                throw new Error('Failed to update department');
            }

            return await response.json();
        } catch (error) {
            console.error('Update department error:', error);
            
            // Return demo response if API is unavailable
            if (error.message.includes('Failed to fetch') || userService.demoMode) {
                return {
                    id: parseInt(id),
                    name: departmentData.name,
                    description: departmentData.description,
                    isActive: departmentData.isActive,
                    createdAt: new Date().toISOString(),
                    employeeCount: 0
                };
            }
            
            throw error;
        }
    }

    // Delete department
    async deleteDepartment(id) {
        try {
            const response = await fetch(`${this.baseUrl}${this.endpoints.BASE}/${id}`, {
                method: 'DELETE',
                headers: userService.getHeaders()
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                if (response.status === 404) {
                    throw new Error('Department not found');
                }
                if (response.status === 409) {
                    throw new Error(errorData.message || 'Cannot delete department with active employees');
                }
                throw new Error('Failed to delete department');
            }

            return true;
        } catch (error) {
            console.error('Delete department error:', error);
            
            // Return demo response if API is unavailable
            if (error.message.includes('Failed to fetch') || userService.demoMode) {
                return true;
            }
            
            throw error;
        }
    }

    // Toggle department active status
    async toggleDepartmentStatus(id) {
        try {
            const response = await fetch(`${this.baseUrl}${this.endpoints.BASE}/${id}/toggle-active`, {
                method: 'PATCH',
                headers: userService.getHeaders()
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                if (response.status === 404) {
                    throw new Error('Department not found');
                }
                if (response.status === 409) {
                    throw new Error(errorData.message || 'Cannot deactivate department with active employees');
                }
                throw new Error('Failed to update department status');
            }

            const result = await response.json();
            return result;
        } catch (error) {
            console.error('Toggle department status error:', error);
            
            // Return demo response if API is unavailable
            if (error.message.includes('Failed to fetch') || userService.demoMode) {
                return { message: 'Department status updated successfully' };
            }
            
            throw error;
        }
    }

    // Demo departments data
    getDemoDepartments() {
        return [
            {
                id: 1,
                name: 'Human Resources',
                description: 'Manages employee relations and policies',
                isActive: true,
                createdAt: '2023-01-01T08:00:00Z',
                employeeCount: 1
            },
            {
                id: 2,
                name: 'Information Technology',
                description: 'Manages technology infrastructure and software development',
                isActive: true,
                createdAt: '2023-01-01T08:00:00Z',
                employeeCount: 1
            },
            {
                id: 3,
                name: 'Marketing',
                description: 'Manages marketing campaigns and brand strategy',
                isActive: true,
                createdAt: '2023-01-01T08:00:00Z',
                employeeCount: 1
            },
            {
                id: 4,
                name: 'Finance',
                description: 'Financial planning and accounting',
                isActive: false,
                createdAt: '2023-01-01T08:00:00Z',
                employeeCount: 0
            },
            {
                id: 5,
                name: 'Operations',
                description: 'Operations and logistics management',
                isActive: false,
                createdAt: '2023-01-01T08:00:00Z',
                employeeCount: 0
            }
        ];
    }
}

// Create global instance
window.departmentService = new DepartmentService();
