/**
 * Example JavaScript file for testing the Cursor-Style Agent Extension
 * This file contains various code patterns that can be enhanced using the extension
 */

// Simple function without error handling - Test Smart Edit here
function divide(a, b) {
    return a / b;
}

// Function without documentation - Test documentation generation
function calculateDiscount(price, discountPercent) {
    return price * (discountPercent / 100);
}

// Nested if statements - Test refactoring
function validateUser(user) {
    if (user) {
        if (user.email) {
            if (user.email.includes('@')) {
                if (user.password) {
                    if (user.password.length >= 8) {
                        return true;
                    }
                }
            }
        }
    }
    return false;
}

// Old-style function - Test modernization
var calculateTotal = function(items) {
    var total = 0;
    for (var i = 0; i < items.length; i++) {
        total += items[i].price;
    }
    return total;
};

// Class without proper structure - Test enhancement
class UserManager {
    constructor() {
        this.users = [];
    }
    
    add(user) {
        this.users.push(user);
    }
    
    find(id) {
        for (let i = 0; i < this.users.length; i++) {
            if (this.users[i].id === id) {
                return this.users[i];
            }
        }
    }
    
    remove(id) {
        for (let i = 0; i < this.users.length; i++) {
            if (this.users[i].id === id) {
                this.users.splice(i, 1);
                break;
            }
        }
    }
}

// Async function without error handling - Test improvement
async function fetchUserData(userId) {
    const response = await fetch('/api/users/' + userId);
    const data = await response.json();
    return data;
}

// Function with magic numbers - Test refactoring
function calculateTax(amount) {
    if (amount < 1000) {
        return amount * 0.05;
    } else if (amount < 5000) {
        return amount * 0.10;
    } else {
        return amount * 0.15;
    }
}

// Test Instructions for Smart Edit:
// 1. Place cursor in divide function and ask to "add error handling for division by zero"
// 2. Select calculateDiscount function and ask to "add JSDoc documentation"
// 3. Select validateUser function and ask to "refactor to reduce nesting using guard clauses"
// 4. Select calculateTotal and ask to "modernize to use ES6+ features"
// 5. Select UserManager class and ask to "add proper error handling and documentation"
// 6. Select fetchUserData and ask to "add comprehensive error handling"
// 7. Select calculateTax and ask to "extract magic numbers to constants"
