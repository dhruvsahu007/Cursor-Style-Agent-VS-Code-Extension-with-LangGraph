/**
 * Example TypeScript file for testing the Cursor-Style Agent Extension
 * This file demonstrates TypeScript-specific patterns and improvements
 */

// Interface without documentation - Test documentation generation
interface Product {
    id: string;
    name: string;
    price: number;
    category: string;
    inStock: boolean;
}

// Basic enum - Test enhancement
enum Status {
    Active,
    Inactive,
    Pending
}

// Function without proper typing - Test type improvement
function processOrder(order: any): any {
    // Implementation without proper error handling
    return {
        id: order.id,
        total: order.items.reduce((sum: number, item: any) => sum + item.price, 0)
    };
}

// Class without proper access modifiers and documentation
class OrderService {
    orders: any[] = [];
    
    addOrder(order: any) {
        this.orders.push(order);
    }
    
    getOrder(id: string) {
        return this.orders.find(order => order.id === id);
    }
    
    updateOrderStatus(id: string, status: Status) {
        const order = this.getOrder(id);
        if (order) {
            order.status = status;
        }
    }
    
    calculateTotal(orderId: string) {
        const order = this.getOrder(orderId);
        return order.items.reduce((sum: number, item: any) => sum + item.price, 0);
    }
}

// Generic function without constraints - Test improvement
function clone<T>(obj: T): T {
    return JSON.parse(JSON.stringify(obj));
}

// Async function with basic error handling - Test enhancement
async function fetchProducts(): Promise<Product[]> {
    try {
        const response = await fetch('/api/products');
        return response.json();
    } catch (error) {
        console.log(error);
        return [];
    }
}

// Utility type definitions - Test documentation
type UserRole = 'admin' | 'user' | 'guest';

interface User {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    createdAt: Date;
}

// Class with mixed concerns - Test refactoring
class UserController {
    private users: User[] = [];
    
    // Database operations mixed with business logic
    createUser(userData: Partial<User>) {
        const user: User = {
            id: Math.random().toString(36),
            name: userData.name || '',
            email: userData.email || '',
            role: userData.role || 'user',
            createdAt: new Date()
        };
        
        // Validation logic
        if (!user.email.includes('@')) {
            throw new Error('Invalid email');
        }
        
        // Business logic
        if (this.users.find(u => u.email === user.email)) {
            throw new Error('Email already exists');
        }
        
        // Persistence
        this.users.push(user);
        
        // Logging
        console.log('User created:', user.id);
        
        return user;
    }
    
    deleteUser(id: string) {
        const index = this.users.findIndex(u => u.id === id);
        if (index !== -1) {
            this.users.splice(index, 1);
            return true;
        }
        return false;
    }
}

// Function with complex logic - Test simplification
function calculateShippingCost(order: any, user: User): number {
    let cost = 0;
    
    if (order.items.length > 0) {
        const totalWeight = order.items.reduce((sum: number, item: any) => sum + item.weight, 0);
        
        if (totalWeight < 1) {
            cost = 5;
        } else if (totalWeight < 5) {
            cost = 10;
        } else if (totalWeight < 10) {
            cost = 15;
        } else {
            cost = 25;
        }
        
        if (user.role === 'admin') {
            cost = 0;
        } else if (user.role === 'user' && order.total > 100) {
            cost = cost * 0.5;
        }
        
        if (order.urgent) {
            cost = cost * 2;
        }
    }
    
    return cost;
}

// Test Instructions for Smart Edit:
// 1. Add comprehensive TypeScript documentation to interfaces
// 2. Improve type safety in processOrder function
// 3. Add proper access modifiers and error handling to OrderService
// 4. Add generic constraints to clone function
// 5. Enhance error handling in fetchProducts
// 6. Refactor UserController to separate concerns
// 7. Simplify calculateShippingCost logic with strategy pattern
