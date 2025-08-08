import * as vscode from 'vscode';
import { CodeEditingManager } from '../core/codeEditingManager';
import { SearchManager, SearchResult } from '../core/searchManager';

export interface EditContext {
    instruction: string;
    editor: vscode.TextEditor;
    selectedText?: string;
    cursorPosition: vscode.Position;
    documentContext: string;
}

export interface EditStrategy {
    type: 'replace' | 'insert' | 'search-replace' | 'refactor';
    confidence: number;
    description: string;
    operations: any[];
}

export class SmartEditNode {
    private codeEditingManager: CodeEditingManager;
    private searchManager: SearchManager;

    constructor(codeEditingManager: CodeEditingManager, searchManager: SearchManager) {
        this.codeEditingManager = codeEditingManager;
        this.searchManager = searchManager;
    }

    /**
     * Analyze the edit instruction and determine the best strategy
     */
    async analyzeEditInstruction(context: EditContext): Promise<EditStrategy> {
        const instruction = context.instruction.toLowerCase();
        const strategies: EditStrategy[] = [];

        // Pattern matching for different edit types
        if (this.isReplaceOperation(instruction)) {
            strategies.push(await this.createReplaceStrategy(context));
        }

        if (this.isInsertOperation(instruction)) {
            strategies.push(await this.createInsertStrategy(context));
        }

        if (this.isSearchReplaceOperation(instruction)) {
            strategies.push(await this.createSearchReplaceStrategy(context));
        }

        if (this.isRefactorOperation(instruction)) {
            strategies.push(await this.createRefactorStrategy(context));
        }

        // Return the strategy with highest confidence
        if (strategies.length === 0) {
            return this.createDefaultStrategy(context);
        }

        return strategies.reduce((best, current) => 
            current.confidence > best.confidence ? current : best
        );
    }

    private isReplaceOperation(instruction: string): boolean {
        const replaceKeywords = ['replace', 'change', 'modify', 'update', 'fix'];
        return replaceKeywords.some(keyword => instruction.includes(keyword));
    }

    private isInsertOperation(instruction: string): boolean {
        const insertKeywords = ['add', 'insert', 'create', 'append', 'prepend'];
        return insertKeywords.some(keyword => instruction.includes(keyword));
    }

    private isSearchReplaceOperation(instruction: string): boolean {
        const searchReplaceKeywords = ['find and replace', 'search and replace', 'replace all'];
        return searchReplaceKeywords.some(keyword => instruction.includes(keyword));
    }

    private isRefactorOperation(instruction: string): boolean {
        const refactorKeywords = ['refactor', 'extract', 'rename', 'move', 'organize'];
        return refactorKeywords.some(keyword => instruction.includes(keyword));
    }

    private async createReplaceStrategy(context: EditContext): Promise<EditStrategy> {
        const confidence = context.selectedText ? 0.9 : 0.6;
        
        return {
            type: 'replace',
            confidence,
            description: `Replace ${context.selectedText ? 'selected text' : 'text at cursor'}`,
            operations: [{
                type: 'replace',
                range: context.editor.selection,
                newText: await this.generateReplacement(context)
            }]
        };
    }

    private async createInsertStrategy(context: EditContext): Promise<EditStrategy> {
        return {
            type: 'insert',
            confidence: 0.8,
            description: 'Insert new code at cursor position',
            operations: [{
                type: 'insert',
                position: context.cursorPosition,
                text: await this.generateInsertion(context)
            }]
        };
    }

    private async createSearchReplaceStrategy(context: EditContext): Promise<EditStrategy> {
        const searchTerms = this.extractSearchTerms(context.instruction);
        
        return {
            type: 'search-replace',
            confidence: 0.7,
            description: `Search and replace pattern: ${searchTerms.search} → ${searchTerms.replace}`,
            operations: [{
                type: 'search-replace',
                searchPattern: searchTerms.search,
                replaceText: searchTerms.replace,
                useRegex: this.containsRegexPattern(searchTerms.search)
            }]
        };
    }

    private async createRefactorStrategy(context: EditContext): Promise<EditStrategy> {
        return {
            type: 'refactor',
            confidence: 0.6,
            description: 'Refactor code based on instruction',
            operations: await this.generateRefactorOperations(context)
        };
    }

    private createDefaultStrategy(context: EditContext): EditStrategy {
        return {
            type: 'insert',
            confidence: 0.3,
            description: 'Default: Insert comment with instruction',
            operations: [{
                type: 'insert',
                position: context.cursorPosition,
                text: `// TODO: ${context.instruction}`
            }]
        };
    }

    /**
     * Execute the selected edit strategy
     */
    async executeStrategy(strategy: EditStrategy, context: EditContext): Promise<boolean> {
        try {
            switch (strategy.type) {
                case 'replace':
                    return await this.executeReplaceStrategy(strategy, context);
                
                case 'insert':
                    return await this.executeInsertStrategy(strategy, context);
                
                case 'search-replace':
                    return await this.executeSearchReplaceStrategy(strategy, context);
                
                case 'refactor':
                    return await this.executeRefactorStrategy(strategy, context);
                
                default:
                    throw new Error(`Unknown strategy type: ${strategy.type}`);
            }
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to execute strategy: ${error}`);
            return false;
        }
    }

    private async executeReplaceStrategy(strategy: EditStrategy, context: EditContext): Promise<boolean> {
        const operation = strategy.operations[0];
        const range = context.editor.selection.isEmpty 
            ? new vscode.Range(context.cursorPosition, context.cursorPosition)
            : context.editor.selection;
        
        return await this.codeEditingManager.replaceText(
            context.editor,
            range,
            operation.newText,
            strategy.description
        );
    }

    private async executeInsertStrategy(strategy: EditStrategy, context: EditContext): Promise<boolean> {
        const operation = strategy.operations[0];
        
        return await this.codeEditingManager.insertAtCursor(
            context.editor,
            operation.text,
            strategy.description
        );
    }

    private async executeSearchReplaceStrategy(strategy: EditStrategy, context: EditContext): Promise<boolean> {
        const operation = strategy.operations[0];
        
        const count = await this.codeEditingManager.searchAndReplace(
            context.editor,
            operation.searchPattern,
            operation.replaceText,
            operation.useRegex
        );
        
        return count > 0;
    }

    private async executeRefactorStrategy(strategy: EditStrategy, context: EditContext): Promise<boolean> {
        // For now, implement basic refactoring
        // In a real implementation, this would use language-specific refactoring tools
        
        return await this.codeEditingManager.insertAtCursor(
            context.editor,
            `// Refactor: ${context.instruction}`,
            strategy.description
        );
    }

    // Helper methods for generating code

    private async generateReplacement(context: EditContext): Promise<string> {
        // This would typically use an AI model to generate the replacement
        // For now, return a placeholder
        return `/* Generated replacement for: ${context.instruction} */`;
    }

    private async generateInsertion(context: EditContext): Promise<string> {
        // This would typically use an AI model to generate the insertion
        // For now, return a placeholder based on the instruction
        
        if (context.instruction.includes('function')) {
            return this.generateFunctionTemplate(context.instruction);
        }
        
        if (context.instruction.includes('class')) {
            return this.generateClassTemplate(context.instruction);
        }
        
        if (context.instruction.includes('comment')) {
            return `// ${context.instruction}`;
        }
        
        return `// TODO: ${context.instruction}`;
    }

    private generateFunctionTemplate(instruction: string): string {
        const functionName = this.extractFunctionName(instruction) || 'newFunction';
        
        return `function ${functionName}() {
    // TODO: Implement ${instruction}
    
}`;
    }

    private generateClassTemplate(instruction: string): string {
        const className = this.extractClassName(instruction) || 'NewClass';
        
        return `class ${className} {
    constructor() {
        // TODO: Implement ${instruction}
    }
}`;
    }

    private extractFunctionName(instruction: string): string | null {
        const match = instruction.match(/function\\s+(\\w+)/i);
        return match ? match[1] : null;
    }

    private extractClassName(instruction: string): string | null {
        const match = instruction.match(/class\\s+(\\w+)/i);
        return match ? match[1] : null;
    }

    private extractSearchTerms(instruction: string): { search: string; replace: string } {
        // Simple pattern extraction - in reality, this would be more sophisticated
        const patterns = [
            /replace\\s+"([^"]+)"\\s+with\\s+"([^"]+)"/i,
            /change\\s+"([^"]+)"\\s+to\\s+"([^"]+)"/i,
            /find\\s+"([^"]+)"\\s+replace\\s+"([^"]+)"/i
        ];

        for (const pattern of patterns) {
            const match = instruction.match(pattern);
            if (match) {
                return { search: match[1], replace: match[2] };
            }
        }

        return { search: '', replace: '' };
    }

    private containsRegexPattern(text: string): boolean {
        const regexChars = /[.*+?^${}()|[\\]\\]/;
        return regexChars.test(text);
    }

    private async generateRefactorOperations(context: EditContext): Promise<any[]> {
        // Placeholder for refactoring operations
        // In a real implementation, this would analyze the code and generate appropriate operations
        
        return [{
            type: 'insert',
            position: context.cursorPosition,
            text: `// Refactoring: ${context.instruction}`
        }];
    }

    /**
     * Get context information for better decision making
     */
    async getDocumentContext(editor: vscode.TextEditor, position: vscode.Position): Promise<string> {
        const document = editor.document;
        const lineCount = document.lineCount;
        
        // Get surrounding lines for context
        const startLine = Math.max(0, position.line - 5);
        const endLine = Math.min(lineCount - 1, position.line + 5);
        
        const range = new vscode.Range(startLine, 0, endLine, document.lineAt(endLine).text.length);
        return document.getText(range);
    }
}
