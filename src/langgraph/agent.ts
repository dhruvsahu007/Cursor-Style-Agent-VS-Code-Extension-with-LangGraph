import * as vscode from 'vscode';
import { SmartEditNode, EditContext } from './smartEditNode';

export interface AgentState {
    instruction: string;
    editor: vscode.TextEditor;
    strategy?: any;
    result?: boolean;
    error?: string;
}

export class LangGraphAgent {
    private smartEditNode: SmartEditNode;
    private isProcessing: boolean = false;

    constructor(smartEditNode: SmartEditNode) {
        this.smartEditNode = smartEditNode;
    }

    /**
     * Main entry point for processing smart edit requests
     */
    async processSmartEdit(editor: vscode.TextEditor, instruction: string): Promise<boolean> {
        if (this.isProcessing) {
            vscode.window.showWarningMessage('Another edit operation is in progress');
            return false;
        }

        this.isProcessing = true;

        try {
            // Initialize agent state
            const state: AgentState = {
                instruction,
                editor
            };

            // Execute the agent workflow
            const result = await this.executeWorkflow(state);
            
            if (result) {
                vscode.window.showInformationMessage('Smart edit completed successfully');
            } else {
                vscode.window.showErrorMessage('Smart edit failed');
            }

            return result;
        } catch (error) {
            vscode.window.showErrorMessage(`Smart edit error: ${error}`);
            return false;
        } finally {
            this.isProcessing = false;
        }
    }

    /**
     * Execute the LangGraph workflow
     */
    private async executeWorkflow(state: AgentState): Promise<boolean> {
        try {
            // Step 1: Create edit context
            const context = await this.createEditContext(state);

            // Step 2: Analyze and determine strategy
            const strategy = await this.smartEditNode.analyzeEditInstruction(context);
            state.strategy = strategy;

            // Step 3: Get user confirmation for complex operations
            if (strategy.confidence < 0.7) {
                const proceed = await this.getUserConfirmation(strategy);
                if (!proceed) {
                    return false;
                }
            }

            // Step 4: Execute the strategy
            const result = await this.smartEditNode.executeStrategy(strategy, context);
            state.result = result;

            return result;
        } catch (error) {
            state.error = error instanceof Error ? error.message : String(error);
            throw error;
        }
    }

    /**
     * Create edit context from current state
     */
    private async createEditContext(state: AgentState): Promise<EditContext> {
        const editor = state.editor;
        const selection = editor.selection;
        const cursorPosition = selection.active;

        const context: EditContext = {
            instruction: state.instruction,
            editor,
            cursorPosition,
            documentContext: await this.smartEditNode.getDocumentContext(editor, cursorPosition)
        };

        // Add selected text if available
        if (!selection.isEmpty) {
            context.selectedText = editor.document.getText(selection);
        }

        return context;
    }

    /**
     * Get user confirmation for low-confidence operations
     */
    private async getUserConfirmation(strategy: any): Promise<boolean> {
        const message = `I'm ${Math.round(strategy.confidence * 100)}% confident about this edit: ${strategy.description}. Continue?`;
        
        const choice = await vscode.window.showWarningMessage(
            message,
            { modal: true },
            'Yes',
            'No'
        );

        return choice === 'Yes';
    }

    /**
     * Enhanced workflow with retry logic
     */
    async processSmartEditWithRetry(
        editor: vscode.TextEditor, 
        instruction: string, 
        maxRetries: number = 2
    ): Promise<boolean> {
        let attempts = 0;
        let lastError: string | undefined;

        while (attempts < maxRetries) {
            try {
                const result = await this.processSmartEdit(editor, instruction);
                if (result) {
                    return true;
                }
            } catch (error) {
                lastError = error instanceof Error ? error.message : String(error);
                console.error(`Attempt ${attempts + 1} failed:`, error);
            }

            attempts++;
            
            if (attempts < maxRetries) {
                const retry = await vscode.window.showErrorMessage(
                    `Edit attempt ${attempts} failed. Try again?`,
                    'Retry',
                    'Cancel'
                );
                
                if (retry !== 'Retry') {
                    break;
                }
            }
        }

        vscode.window.showErrorMessage(
            `All ${maxRetries} attempts failed. Last error: ${lastError || 'Unknown error'}`
        );
        return false;
    }

    /**
     * Batch processing for multiple instructions
     */
    async processBatchInstructions(
        editor: vscode.TextEditor,
        instructions: string[]
    ): Promise<{ success: number; failed: number; results: boolean[] }> {
        const results: boolean[] = [];
        let success = 0;
        let failed = 0;

        for (let i = 0; i < instructions.length; i++) {
            const instruction = instructions[i];
            
            try {
                vscode.window.showInformationMessage(
                    `Processing instruction ${i + 1}/${instructions.length}: ${instruction.substring(0, 50)}...`
                );

                const result = await this.processSmartEdit(editor, instruction);
                results.push(result);
                
                if (result) {
                    success++;
                } else {
                    failed++;
                }

                // Small delay between operations
                await new Promise(resolve => setTimeout(resolve, 500));
            } catch (error) {
                results.push(false);
                failed++;
                console.error(`Batch instruction ${i + 1} failed:`, error);
            }
        }

        vscode.window.showInformationMessage(
            `Batch processing complete: ${success} successful, ${failed} failed`
        );

        return { success, failed, results };
    }

    /**
     * Interactive mode for step-by-step editing
     */
    async startInteractiveMode(editor: vscode.TextEditor): Promise<void> {
        let continueEditing = true;

        while (continueEditing) {
            const instruction = await vscode.window.showInputBox({
                prompt: 'Enter edit instruction (or "exit" to stop)',
                placeHolder: 'e.g., "Add error handling to this function"'
            });

            if (!instruction || instruction.toLowerCase() === 'exit') {
                continueEditing = false;
                break;
            }

            try {
                await this.processSmartEdit(editor, instruction);
            } catch (error) {
                const choice = await vscode.window.showErrorMessage(
                    `Edit failed: ${error}. Continue interactive mode?`,
                    'Continue',
                    'Exit'
                );
                
                if (choice !== 'Continue') {
                    continueEditing = false;
                }
            }
        }

        vscode.window.showInformationMessage('Interactive editing mode ended');
    }

    /**
     * Get current processing status
     */
    getStatus(): { isProcessing: boolean } {
        return { isProcessing: this.isProcessing };
    }

    /**
     * Cancel current operation
     */
    cancel(): void {
        if (this.isProcessing) {
            this.isProcessing = false;
            vscode.window.showInformationMessage('Edit operation cancelled');
        }
    }
}
