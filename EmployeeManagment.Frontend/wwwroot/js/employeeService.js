/**
 * Employee Service - Handles all Employee-related API calls
 */
class EmployeeService {
    constructor() {
        this.baseUrl = API_CONFIG.BACKEND.BASE_URL;
        this.endpoints = API_CONFIG.ENDPOINTS.EMPLOYEES;
    }

    // Get all employees with pagination and search
    async getEmployees(page = 1, pageSize = 10, search = '', departmentId = '', isActive = '') {
        try {
            console.log('EmployeeService.getEmployees called with:', {page, pageSize, search, departmentId, isActive});
            
            // Check if we have a valid token
            if (!userService.isAuthenticated()) {
                console.log('No valid authentication token, using demo data');
                return this.getDemoEmployees(page, pageSize, search, departmentId, isActive);
            }
            
            const params = new URLSearchParams({
                page: page.toString(),
                pageSize: pageSize.toString()
            });

            if (search) params.append('search', search);
            if (departmentId) params.append('departmentId', departmentId);
            if (isActive !== '') params.append('isActive', isActive);

            const url = `${this.baseUrl}${this.endpoints.BASE}?${params}`;
            console.log('Fetching from URL:', url);
            
            const headers = userService.getHeaders();
            console.log('Request headers:', headers);

            const response = await fetch(url, {
                method: 'GET',
                headers: headers
            });

            console.log('Response status:', response.status);
            console.log('Response headers:', response.headers);

            if (response.status === 401) {
                console.log('Unauthorized access - token may be invalid');
                // Try to refresh token or redirect to login
                if (userService.logout) {
                    userService.logout();
                }
                return this.getDemoEmployees(page, pageSize, search, departmentId, isActive);
            }

            if (!response.ok) {
                console.log('API response not ok, status:', response.status, 'statusText:', response.statusText);
                const errorText = await response.text();
                console.log('Error response body:', errorText);
                throw new Error(`Failed to fetch employees: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            console.log('Raw API data received:', data);
            console.log('API data type:', typeof data);
            console.log('API data keys:', Object.keys(data));
            console.log('Is array:', Array.isArray(data));
            
            const totalCount = response.headers.get('X-Total-Count');
            console.log('Total count from header:', totalCount);
            
            // Handle different response structures
            let employees = [];
            let count = 0;
            
            if (Array.isArray(data)) {
                // Direct array response
                console.log('Processing as direct array');
                employees = data;
                count = totalCount ? parseInt(totalCount) : data.length;
            } else if (data && Array.isArray(data.data)) {
                // Paginated response with data property
                console.log('Processing as data.data array');
                employees = data.data;
                count = data.totalCount || data.total || (totalCount ? parseInt(totalCount) : data.data.length);
            } else if (data && Array.isArray(data.employees)) {
                // Response with employees property
                console.log('Processing as data.employees array');
                employees = data.employees;
                count = data.totalCount || data.total || (totalCount ? parseInt(totalCount) : data.employees.length);
            } else if (data && data.result && Array.isArray(data.result)) {
                // Response with result property
                console.log('Processing as data.result array');
                employees = data.result;
                count = data.totalCount || data.total || (totalCount ? parseInt(totalCount) : data.result.length);
            } else if (data && Array.isArray(data.items)) {
                // Response with items property (common in .NET APIs)
                console.log('Processing as data.items array');
                employees = data.items;
                count = data.totalCount || data.total || data.totalItems || (totalCount ? parseInt(totalCount) : data.items.length);
            } else if (data && data.value && Array.isArray(data.value)) {
                // Response with value property (OData style)
                console.log('Processing as data.value array');
                employees = data.value;
                count = data.totalCount || data.total || data['@odata.count'] || (totalCount ? parseInt(totalCount) : data.value.length);
            } else {
                console.log('Unknown response structure, trying to find array properties...');
                // Try to find any array property
                for (const key in data) {
                    if (Array.isArray(data[key])) {
                        console.log(`Found array property: ${key}`, data[key]);
                        employees = data[key];
                        count = totalCount ? parseInt(totalCount) : data[key].length;
                        break;
                    }
                }
                
                // If still no employees found, log all properties
                if (employees.length === 0) {
                    console.log('All data properties:', data);
                    for (const key in data) {
                        console.log(`Property ${key}:`, typeof data[key], data[key]);
                    }
                }
            }
            
            const result = {
                employees: employees,
                totalCount: count
            };
            
            console.log('Processed API response:', result);
            
            // If we got a successful response but no employees, it might be that the database is empty
            if (employees.length === 0 && count === 0) {
                console.log('API returned empty result - database might be empty. Using demo data for better UX.');
                // Don't return demo data here, let the manager handle it
                return result;
            }
            
            return result;
        } catch (error) {
            console.error('Get employees error:', error);
            
            // Check for network errors specifically
            if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
                console.log('Network error - API may be down. Using demo data.');
            } else if (error.message.includes('401') || error.message.includes('Unauthorized')) {
                console.log('Authentication error. Using demo data.');
            } else {
                console.log('Other error occurred:', error.message);
            }
            
            // Return demo data as fallback
            return this.getDemoEmployees(page, pageSize, search, departmentId, isActive);
        }
    }

    // Get employee by ID
    async getEmployee(id) {
        try {
            const response = await fetch(`${this.baseUrl}${this.endpoints.BASE}/${id}`, {
                headers: userService.getHeaders()
            });

            if (!response.ok) {
                throw new Error('Employee not found');
            }

            return await response.json();
        } catch (error) {
            console.error('Get employee error:', error);
            
            if (error.message.includes('Failed to fetch') || userService.demoMode) {
                return this.getDemoEmployee(id);
            }
            
            throw error;
        }
    }

    // Create new employee
    async createEmployee(employeeData) {
        try {
            const response = await fetch(`${this.baseUrl}${this.endpoints.BASE}`, {
                method: 'POST',
                headers: userService.getHeaders(),
                body: JSON.stringify(employeeData)
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to create employee');
            }

            return await response.json();
        } catch (error) {
            console.error('Create employee error:', error);
            
            if (error.message.includes('Failed to fetch') || userService.demoMode) {
                return this.createDemoEmployee(employeeData);
            }
            
            throw error;
        }
    }

    // Update employee
    async updateEmployee(id, employeeData) {
        try {
            const response = await fetch(`${this.baseUrl}${this.endpoints.BASE}/${id}`, {
                method: 'PUT',
                headers: userService.getHeaders(),
                body: JSON.stringify(employeeData)
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to update employee');
            }

            return await response.json();
        } catch (error) {
            console.error('Update employee error:', error);
            
            if (error.message.includes('Failed to fetch') || userService.demoMode) {
                return this.updateDemoEmployee(id, employeeData);
            }
            
            throw error;
        }
    }

    // Delete employee
    async deleteEmployee(id) {
        try {
            const response = await fetch(`${this.baseUrl}${this.endpoints.BASE}/${id}`, {
                method: 'DELETE',
                headers: userService.getHeaders()
            });

            if (!response.ok) {
                throw new Error('Failed to delete employee');
            }

            return true;
        } catch (error) {
            console.error('Delete employee error:', error);
            
            if (error.message.includes('Failed to fetch') || userService.demoMode) {
                return this.deleteDemoEmployee(id);
            }
            
            throw error;
        }
    }

    // Toggle employee status
    async toggleEmployeeStatus(id) {
        try {
            console.log(`Attempting to toggle status for employee ${id}`);
            
            // Try the dedicated toggle endpoint first
            const response = await fetch(`${this.baseUrl}${this.endpoints.TOGGLE_STATUS(id)}`, {
                method: 'PATCH',
                headers: userService.getHeaders()
            });

            if (response.ok) {
                const result = await response.json();
                console.log('Toggle successful:', result);
                return result;
            }

            // If toggle endpoint doesn't exist (404), use alternative method
            if (response.status === 404) {
                console.log('Toggle endpoint not found, using alternative method...');
                return await this.toggleEmployeeStatusAlternative(id);
            }

            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || 'Failed to toggle employee status');

        } catch (error) {
            console.error('Toggle employee status error:', error);
            
            // If network error or 404, try alternative method
            if (error.message.includes('Failed to fetch') || error.message.includes('404')) {
                console.log('Trying alternative toggle method...');
                return await this.toggleEmployeeStatusAlternative(id);
            }
            
            if (userService.demoMode) {
                return this.toggleDemoEmployeeStatus(id);
            }
            
            throw error;
        }
    }

    // Alternative method: Get employee, toggle status, then update
    async toggleEmployeeStatusAlternative(id) {
        try {
            console.log(`Using alternative toggle method for employee ${id}`);
            
            // First, get the current employee data
            const employee = await this.getEmployee(id);
            console.log(`Current employee status: ${employee.isActive}`);
            
            // Toggle the status
            const updatedEmployee = {
                ...employee,
                isActive: !employee.isActive
            };
            
            console.log(`Updating employee ${id} status to: ${updatedEmployee.isActive}`);
            
            // Update the employee with new status
            const result = await this.updateEmployee(id, updatedEmployee);
            
            console.log(`Employee ${id} status updated successfully via alternative method`);
            
            return {
                success: true,
                message: 'Employee status updated successfully',
                employee: result
            };
            
        } catch (error) {
            console.error('Alternative toggle method error:', error);
            throw new Error('Failed to toggle employee status: ' + error.message);
        }
    }

    // Demo data methods
    getDemoEmployees(page = 1, pageSize = 10, search = '', departmentId = '', isActive = '') {
        console.log('Getting demo employees with params:', {page, pageSize, search, departmentId, isActive});
        
        const demoEmployees = [
            {
                id: 1,
                firstName: 'Juan',
                lastName: 'Pérez',
                documentNumber: '12345678',
                email: 'juan.perez@demo.com',
                phone: '555-0101',
                salary: 50000,
                hireDate: '2023-01-15',
                terminationDate: null,
                isActive: true,
                notes: 'Excellent performance',
                departmentId: 1,
                department: { id: 1, name: 'IT', description: 'Information Technology' },
                createdAt: '2023-01-15T08:00:00Z',
                updatedAt: null
            },
            {
                id: 2,
                firstName: 'María',
                lastName: 'García',
                documentNumber: '87654321',
                email: 'maria.garcia@demo.com',
                phone: '555-0102',
                salary: 45000,
                hireDate: '2023-02-01',
                terminationDate: null,
                isActive: true,
                notes: 'Great team player',
                departmentId: 2,
                department: { id: 2, name: 'HR', description: 'Human Resources' },
                createdAt: '2023-02-01T08:00:00Z',
                updatedAt: null
            },
            {
                id: 3,
                firstName: 'Carlos',
                lastName: 'López',
                documentNumber: '11223344',
                email: 'carlos.lopez@demo.com',
                phone: '555-0103',
                salary: 55000,
                hireDate: '2022-11-10',
                terminationDate: null,
                isActive: false,
                notes: 'On leave',
                departmentId: 1,
                department: { id: 1, name: 'IT', description: 'Information Technology' },
                createdAt: '2022-11-10T08:00:00Z',
                updatedAt: '2023-06-15T10:30:00Z'
            },
            {
                id: 4,
                firstName: 'Ana',
                lastName: 'Martínez',
                documentNumber: '44332211',
                email: 'ana.martinez@demo.com',
                phone: '555-0104',
                salary: 48000,
                hireDate: '2023-03-20',
                terminationDate: null,
                isActive: true,
                notes: 'New hire, showing promise',
                departmentId: 3,
                department: { id: 3, name: 'Finance', description: 'Financial Department' },
                createdAt: '2023-03-20T08:00:00Z',
                updatedAt: null
            },
            {
                id: 5,
                firstName: 'Roberto',
                lastName: 'Silva',
                documentNumber: '55667788',
                email: 'roberto.silva@demo.com',
                phone: '555-0105',
                salary: 52000,
                hireDate: '2023-01-30',
                terminationDate: null,
                isActive: true,
                notes: 'Senior developer',
                departmentId: 1,
                department: { id: 1, name: 'IT', description: 'Information Technology' },
                createdAt: '2023-01-30T08:00:00Z',
                updatedAt: null
            },
            {
                id: 6,
                firstName: 'Laura',
                lastName: 'Hernández',
                documentNumber: '99887766',
                email: 'laura.hernandez@demo.com',
                phone: '555-0106',
                salary: 46000,
                hireDate: '2023-04-10',
                terminationDate: null,
                isActive: true,
                notes: 'Marketing specialist',
                departmentId: 4,
                department: { id: 4, name: 'Marketing', description: 'Marketing and Sales' },
                createdAt: '2023-04-10T08:00:00Z',
                updatedAt: null
            }
        ];

        // Apply filters
        let filteredEmployees = demoEmployees;

        if (search) {
            const searchLower = search.toLowerCase();
            filteredEmployees = filteredEmployees.filter(emp => 
                emp.firstName.toLowerCase().includes(searchLower) ||
                emp.lastName.toLowerCase().includes(searchLower) ||
                emp.email.toLowerCase().includes(searchLower) ||
                emp.documentNumber.includes(search)
            );
        }

        if (departmentId) {
            filteredEmployees = filteredEmployees.filter(emp => emp.departmentId === parseInt(departmentId));
        }

        if (isActive !== '') {
            filteredEmployees = filteredEmployees.filter(emp => emp.isActive === (isActive === 'true'));
        }

        // Apply pagination
        const startIndex = (page - 1) * pageSize;
        const endIndex = startIndex + pageSize;
        const paginatedEmployees = filteredEmployees.slice(startIndex, endIndex);

        const result = {
            employees: paginatedEmployees,
            totalCount: filteredEmployees.length
        };
        
        console.log('Demo employees result:', result);
        return result;
    }

    getDemoEmployee(id) {
        const demoData = this.getDemoEmployees(1, 100);
        const employee = demoData.employees.find(emp => emp.id === parseInt(id));
        
        if (!employee) {
            throw new Error('Employee not found');
        }
        
        return employee;
    }

    createDemoEmployee(employeeData) {
        const newEmployee = {
            id: Date.now(), // Simple ID generation for demo
            ...employeeData,
            createdAt: new Date().toISOString(),
            updatedAt: null
        };
        
        return newEmployee;
    }

    updateDemoEmployee(id, employeeData) {
        return {
            id: parseInt(id),
            ...employeeData,
            updatedAt: new Date().toISOString()
        };
    }

    deleteDemoEmployee(id) {
        return true;
    }

    toggleDemoEmployeeStatus(id) {
        // For demo mode, we need to simulate the toggle by returning success
        // The UI will handle the visual update
        return {
            message: 'Employee status updated successfully',
            success: true
        };
    }
}

// Create global instance
window.employeeService = new EmployeeService();
