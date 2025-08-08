# Cursor-Style Agent VS Code Extension with LangGraph

An AI-powered VS Code extension that provides intelligent code editing and search capabilities using LangGraph architecture.

## Features

### 🎯 Smart Edit Node
- **Intelligent Edit Strategy Selection**: Automatically determines the best editing approach based on your instruction
- **Context-Aware Code Generation**: Uses document context to make informed editing decisions
- **Multiple Edit Types**: Supports replace, insert, search-replace, and refactor operations
- **Confidence-Based Validation**: Asks for confirmation on low-confidence operations

### 🔍 Advanced Search Capabilities
- **Semantic Code Search**: Find code using natural language descriptions
- **Regex-Based Search**: Powerful pattern matching across your codebase
- **Symbol-Based Search**: Search for functions, classes, variables, and other code symbols
- **Multi-Criteria Search**: Combine text, regex, and symbol searches

### 📝 Code Editing Tools
- **Replace Text in Specific Lines**: Precise text replacement with range selection
- **Insert Code at Cursor Position**: Smart insertion with context awareness
- **Search and Replace Operations**: Bulk text replacement with pattern matching
- **Batch Edit Operations**: Apply multiple edits in a single transaction

### 📊 Edit History Tracking
- **Complete Edit History**: Track all code modifications with timestamps
- **Undo/Redo Support**: Navigate through edit history
- **Export/Import History**: Backup and restore your edit history
- **Statistics Dashboard**: View editing patterns and statistics

## Installation

### Prerequisites
- VS Code 1.74.0 or higher
- Node.js 16.x or higher
- TypeScript 4.9.4 or higher

### Setup Instructions

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd cursor-style-agent-vscode
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Compile the extension**:
   ```bash
   npm run compile
   ```

4. **Install in VS Code**:
   - Open VS Code
   - Press `Ctrl+Shift+P` (or `Cmd+Shift+P` on Mac)
   - Type "Extensions: Install from VSIX"
   - Select the generated `.vsix` file

5. **Alternative: Development Mode**:
   - Open the project in VS Code
   - Press `F5` to launch a new Extension Development Host window
   - The extension will be loaded automatically

## Usage Guide

### Quick Start

1. **Open any code file** in VS Code
2. **Position your cursor** where you want to make changes
3. **Use keyboard shortcuts** or command palette:
   - `Ctrl+Shift+E`: Smart Edit
   - `Ctrl+Shift+S`: Semantic Search
   - `Ctrl+Shift+P` → "Cursor Agent: ..."

### Command Reference

| Command | Shortcut | Description |
|---------|----------|-------------|
| Smart Edit | `Ctrl+Shift+E` | AI-powered code editing |
| Semantic Search | `Ctrl+Shift+S` | Natural language code search |
| Regex Search | - | Pattern-based code search |
| Replace Text | - | Replace selected text |
| Insert at Cursor | - | Insert text at current position |
| Show Edit History | - | View edit history |

### Smart Edit Examples

#### 1. Adding Error Handling
```javascript
// Before: Simple function
function divide(a, b) {
    return a / b;
}

// Instruction: "Add error handling for division by zero"
// After: Function with error handling
function divide(a, b) {
    if (b === 0) {
        throw new Error("Division by zero is not allowed");
    }
    return a / b;
}
```

#### 2. Creating Documentation
```javascript
// Before: Undocumented function
function calculateTotal(items) {
    return items.reduce((sum, item) => sum + item.price, 0);
}

// Instruction: "Add JSDoc documentation"
// After: Documented function
/**
 * Calculates the total price of all items
 * @param {Array} items - Array of items with price property
 * @returns {number} Total price of all items
 */
function calculateTotal(items) {
    return items.reduce((sum, item) => sum + item.price, 0);
}
```

#### 3. Refactoring Code
```javascript
// Before: Nested if statements
if (user) {
    if (user.isActive) {
        if (user.hasPermission) {
            return true;
        }
    }
}
return false;

// Instruction: "Refactor to reduce nesting"
// After: Guard clauses
if (!user) return false;
if (!user.isActive) return false;
if (!user.hasPermission) return false;
return true;
```

### Search Examples

#### 1. Semantic Search
- **Query**: "function that handles authentication"
- **Results**: Finds all authentication-related functions
- **Use Case**: Locate functionality without knowing exact names

#### 2. Regex Search
- **Pattern**: `function\\s+\\w+\\s*\\(`
- **Results**: Finds all function declarations
- **Use Case**: Pattern-based code discovery

#### 3. Symbol Search
- **Query**: "UserService"
- **Results**: Finds class definitions, imports, and usage
- **Use Case**: Navigate to specific symbols quickly

## Architecture

### LangGraph Integration

```mermaid
graph TD
    A[User Input] --> B[LangGraph Agent]
    B --> C[Smart Edit Node]
    C --> D[Strategy Analysis]
    D --> E[Edit Execution]
    E --> F[History Tracking]
    
    G[Search Manager] --> H[Semantic Search]
    G --> I[Regex Search]
    G --> J[Symbol Search]
    
    K[Code Editing Manager] --> L[Text Operations]
    K --> M[Batch Operations]
    K --> N[Validation]
```

### Core Components

1. **LangGraph Agent** (`src/langgraph/agent.ts`)
   - Orchestrates the editing workflow
   - Manages state and error handling
   - Provides batch processing capabilities

2. **Smart Edit Node** (`src/langgraph/smartEditNode.ts`)
   - Analyzes edit instructions
   - Selects optimal editing strategies
   - Generates context-aware code

3. **Code Editing Manager** (`src/core/codeEditingManager.ts`)
   - Handles VS Code TextEditor API operations
   - Manages edit transactions
   - Provides undo/redo support

4. **Search Manager** (`src/core/searchManager.ts`)
   - Implements multiple search strategies
   - Integrates with VS Code's search APIs
   - Provides result ranking and filtering

5. **Edit History Manager** (`src/core/editHistoryManager.ts`)
   - Tracks all edit operations
   - Provides history persistence
   - Enables edit analytics

## Configuration

### Settings

Access settings via `File > Preferences > Settings` and search for "Cursor Agent":

- **Enable Logging** (`cursor-agent.enableLogging`): Enable debug logging
- **Max History Entries** (`cursor-agent.maxHistoryEntries`): Maximum edit history entries (default: 100)

### Customization

You can customize the extension behavior by modifying:

1. **Edit Strategies**: Add new patterns in `smartEditNode.ts`
2. **Search Patterns**: Extend search capabilities in `searchManager.ts`
3. **Key Bindings**: Modify shortcuts in `package.json`

## Development

### Project Structure

```
src/
├── extension.ts              # Main extension entry point
├── core/
│   ├── codeEditingManager.ts # Code editing operations
│   ├── searchManager.ts      # Search functionality
│   └── editHistoryManager.ts # History tracking
└── langgraph/
    ├── agent.ts              # LangGraph agent orchestration
    └── smartEditNode.ts      # Intelligent edit node
```

### Building

```bash
# Compile TypeScript
npm run compile

# Watch mode for development
npm run watch

# Package extension
vsce package
```

### Testing

```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage
```

## Troubleshooting

### Common Issues

1. **Extension not loading**
   - Check VS Code version compatibility
   - Ensure all dependencies are installed
   - Check the developer console for errors

2. **Smart edit not working**
   - Verify the file is editable
   - Check if another extension is interfering
   - Try restarting VS Code

3. **Search returning no results**
   - Ensure workspace folder is open
   - Check file patterns and exclusions
   - Verify search syntax

### Debug Mode

Enable debug logging in settings and check the Output panel:
1. `View > Output`
2. Select "Cursor Agent" from the dropdown
3. Look for error messages and warnings

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

### Development Guidelines

- Follow TypeScript best practices
- Add JSDoc comments for public APIs
- Include unit tests for new features
- Update documentation for user-facing changes

## License

MIT License - see LICENSE file for details

## Roadmap

- [ ] Integration with popular AI models (GPT, Claude)
- [ ] Advanced refactoring capabilities
- [ ] Multi-language support
- [ ] Collaborative editing features
- [ ] Plugin system for custom edit strategies
- [ ] Integration with version control systems

## Support

- **Issues**: Report bugs and feature requests on GitHub
- **Documentation**: Check the wiki for detailed guides
- **Community**: Join our Discord server for discussions

---

**Made with ❤️ by the Cursor Agent team**
