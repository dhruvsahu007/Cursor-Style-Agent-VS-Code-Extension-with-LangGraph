import * as vscode from 'vscode';
import { EditHistoryManager, EditHistoryEntry } from './editHistoryManager';

export interface EditOperation {
    type: 'replace' | 'insert' | 'delete';
    position: vscode.Position | vscode.Range;
    text: string;
    description: string;
}

export class CodeEditingManager {
    private editHistoryManager: EditHistoryManager;

    constructor(editHistoryManager: EditHistoryManager) {
        this.editHistoryManager = editHistoryManager;
    }

    /**
     * Replace text in specific lines
     */
    async replaceText(
        editor: vscode.TextEditor,
        range: vscode.Range,
        newText: string,
        description?: string
    ): Promise<boolean> {
        try {
            const oldText = editor.document.getText(range);
            
            const edit = new vscode.WorkspaceEdit();
            edit.replace(editor.document.uri, range, newText);
            
            const success = await vscode.workspace.applyEdit(edit);
            
            if (success) {
                // Record in history
                const historyEntry: EditHistoryEntry = {
                    operation: 'replace',
                    fileName: editor.document.fileName,
                    timestamp: new Date(),
                    description: description || `Replaced text at line ${range.start.line + 1}`,
                    oldText,
                    newText,
                    position: range
                };
                
                this.editHistoryManager.addEntry(historyEntry);
                
                vscode.window.showInformationMessage('Text replaced successfully');
            }
            
            return success;
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to replace text: ${error}`);
            return false;
        }
    }

    /**
     * Insert code at cursor position
     */
    async insertAtCursor(
        editor: vscode.TextEditor,
        text: string,
        description?: string
    ): Promise<boolean> {
        try {
            const position = editor.selection.active;
            
            const edit = new vscode.WorkspaceEdit();
            edit.insert(editor.document.uri, position, text);
            
            const success = await vscode.workspace.applyEdit(edit);
            
            if (success) {
                // Record in history
                const historyEntry: EditHistoryEntry = {
                    operation: 'insert',
                    fileName: editor.document.fileName,
                    timestamp: new Date(),
                    description: description || `Inserted text at line ${position.line + 1}`,
                    newText: text,
                    position
                };
                
                this.editHistoryManager.addEntry(historyEntry);
                
                vscode.window.showInformationMessage('Text inserted successfully');
            }
            
            return success;
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to insert text: ${error}`);
            return false;
        }
    }

    /**
     * Replace text using search and replace pattern
     */
    async searchAndReplace(
        editor: vscode.TextEditor,
        searchPattern: string,
        replaceText: string,
        useRegex: boolean = false
    ): Promise<number> {
        try {
            let replacementCount = 0;
            const document = editor.document;
            const text = document.getText();
            
            let pattern: RegExp;
            if (useRegex) {
                pattern = new RegExp(searchPattern, 'g');
            } else {
                pattern = new RegExp(searchPattern.replace(/[.*+?^${}()|[\\]\\]/g, '\\\\$&'), 'g');
            }
            
            const matches = [...text.matchAll(pattern)];
            
            if (matches.length === 0) {
                vscode.window.showInformationMessage('No matches found');
                return 0;
            }
            
            const edit = new vscode.WorkspaceEdit();
            
            // Process matches in reverse order to maintain correct positions
            for (let i = matches.length - 1; i >= 0; i--) {
                const match = matches[i];
                if (match.index !== undefined) {
                    const startPos = document.positionAt(match.index);
                    const endPos = document.positionAt(match.index + match[0].length);
                    const range = new vscode.Range(startPos, endPos);
                    
                    edit.replace(document.uri, range, replaceText);
                    replacementCount++;
                }
            }
            
            const success = await vscode.workspace.applyEdit(edit);
            
            if (success && replacementCount > 0) {
                // Record in history
                const historyEntry: EditHistoryEntry = {
                    operation: 'replace',
                    fileName: editor.document.fileName,
                    timestamp: new Date(),
                    description: `Search and replace: ${replacementCount} occurrences of "${searchPattern}"`,
                    oldText: searchPattern,
                    newText: replaceText
                };
                
                this.editHistoryManager.addEntry(historyEntry);
                
                vscode.window.showInformationMessage(`Replaced ${replacementCount} occurrences`);
            }
            
            return replacementCount;
        } catch (error) {
            vscode.window.showErrorMessage(`Search and replace failed: ${error}`);
            return 0;
        }
    }

    /**
     * Insert text at specific line
     */
    async insertAtLine(
        editor: vscode.TextEditor,
        lineNumber: number,
        text: string,
        description?: string
    ): Promise<boolean> {
        try {
            const position = new vscode.Position(lineNumber, 0);
            const textToInsert = text.endsWith('\\n') ? text : text + '\\n';
            
            const edit = new vscode.WorkspaceEdit();
            edit.insert(editor.document.uri, position, textToInsert);
            
            const success = await vscode.workspace.applyEdit(edit);
            
            if (success) {
                // Record in history
                const historyEntry: EditHistoryEntry = {
                    operation: 'insert',
                    fileName: editor.document.fileName,
                    timestamp: new Date(),
                    description: description || `Inserted text at line ${lineNumber + 1}`,
                    newText: textToInsert,
                    position
                };
                
                this.editHistoryManager.addEntry(historyEntry);
            }
            
            return success;
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to insert text at line: ${error}`);
            return false;
        }
    }

    /**
     * Delete text in specified range
     */
    async deleteText(
        editor: vscode.TextEditor,
        range: vscode.Range,
        description?: string
    ): Promise<boolean> {
        try {
            const oldText = editor.document.getText(range);
            
            const edit = new vscode.WorkspaceEdit();
            edit.delete(editor.document.uri, range);
            
            const success = await vscode.workspace.applyEdit(edit);
            
            if (success) {
                // Record in history
                const historyEntry: EditHistoryEntry = {
                    operation: 'delete',
                    fileName: editor.document.fileName,
                    timestamp: new Date(),
                    description: description || `Deleted text at line ${range.start.line + 1}`,
                    oldText,
                    position: range
                };
                
                this.editHistoryManager.addEntry(historyEntry);
            }
            
            return success;
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to delete text: ${error}`);
            return false;
        }
    }

    /**
     * Apply multiple edits as a batch operation
     */
    async applyBatchEdits(
        editor: vscode.TextEditor,
        operations: EditOperation[],
        description?: string
    ): Promise<boolean> {
        try {
            const edit = new vscode.WorkspaceEdit();
            
            for (const operation of operations) {
                switch (operation.type) {
                    case 'replace':
                        if (operation.position instanceof vscode.Range) {
                            edit.replace(editor.document.uri, operation.position, operation.text);
                        }
                        break;
                    case 'insert':
                        if (operation.position instanceof vscode.Position) {
                            edit.insert(editor.document.uri, operation.position, operation.text);
                        }
                        break;
                    case 'delete':
                        if (operation.position instanceof vscode.Range) {
                            edit.delete(editor.document.uri, operation.position);
                        }
                        break;
                }
            }
            
            const success = await vscode.workspace.applyEdit(edit);
            
            if (success) {
                // Record batch operation in history
                const historyEntry: EditHistoryEntry = {
                    operation: 'batch',
                    fileName: editor.document.fileName,
                    timestamp: new Date(),
                    description: description || `Batch edit: ${operations.length} operations`
                };
                
                this.editHistoryManager.addEntry(historyEntry);
                
                vscode.window.showInformationMessage(`Applied ${operations.length} edits successfully`);
            }
            
            return success;
        } catch (error) {
            vscode.window.showErrorMessage(`Batch edit failed: ${error}`);
            return false;
        }
    }
}
