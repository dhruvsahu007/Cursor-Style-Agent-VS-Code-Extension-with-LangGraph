import * as vscode from 'vscode';
import { CodeEditingManager } from './core/codeEditingManager';
import { SearchManager } from './core/searchManager';
import { EditHistoryManager } from './core/editHistoryManager';
import { SmartEditNode } from './langgraph/smartEditNode';
import { LangGraphAgent } from './langgraph/agent';

let codeEditingManager: CodeEditingManager;
let searchManager: SearchManager;
let editHistoryManager: EditHistoryManager;
let smartEditNode: SmartEditNode;
let langGraphAgent: LangGraphAgent;

export function activate(context: vscode.ExtensionContext) {
    console.log('Cursor-Style Agent extension is now active!');

    // Initialize managers
    editHistoryManager = new EditHistoryManager(context);
    codeEditingManager = new CodeEditingManager(editHistoryManager);
    searchManager = new SearchManager();
    smartEditNode = new SmartEditNode(codeEditingManager, searchManager);
    langGraphAgent = new LangGraphAgent(smartEditNode);

    // Register commands
    const commands = [
        vscode.commands.registerCommand('cursor-agent.smartEdit', async () => {
            await handleSmartEdit();
        }),
        
        vscode.commands.registerCommand('cursor-agent.semanticSearch', async () => {
            await handleSemanticSearch();
        }),
        
        vscode.commands.registerCommand('cursor-agent.regexSearch', async () => {
            await handleRegexSearch();
        }),
        
        vscode.commands.registerCommand('cursor-agent.replaceText', async () => {
            await handleReplaceText();
        }),
        
        vscode.commands.registerCommand('cursor-agent.insertAtCursor', async () => {
            await handleInsertAtCursor();
        }),
        
        vscode.commands.registerCommand('cursor-agent.showEditHistory', async () => {
            await handleShowEditHistory();
        })
    ];

    context.subscriptions.push(...commands);

    // Show welcome message
    vscode.window.showInformationMessage('Cursor-Style AI Agent is ready!');
}

async function handleSmartEdit() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showErrorMessage('No active editor found');
        return;
    }

    const instruction = await vscode.window.showInputBox({
        prompt: 'Enter your edit instruction',
        placeHolder: 'e.g., "Add error handling to this function"'
    });

    if (!instruction) {
        return;
    }

    try {
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Processing smart edit...',
            cancellable: false
        }, async () => {
            await langGraphAgent.processSmartEdit(editor, instruction);
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Smart edit failed: ${error}`);
    }
}

async function handleSemanticSearch() {
    const query = await vscode.window.showInputBox({
        prompt: 'Enter semantic search query',
        placeHolder: 'e.g., "function that handles authentication"'
    });

    if (!query) {
        return;
    }

    try {
        const results = await searchManager.semanticSearch(query);
        await showSearchResults(results, 'Semantic Search Results');
    } catch (error) {
        vscode.window.showErrorMessage(`Semantic search failed: ${error}`);
    }
}

async function handleRegexSearch() {
    const pattern = await vscode.window.showInputBox({
        prompt: 'Enter regex pattern',
        placeHolder: 'e.g., "function\\s+\\w+\\s*\\("'
    });

    if (!pattern) {
        return;
    }

    try {
        const results = await searchManager.regexSearch(pattern);
        await showSearchResults(results, 'Regex Search Results');
    } catch (error) {
        vscode.window.showErrorMessage(`Regex search failed: ${error}`);
    }
}

async function handleReplaceText() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showErrorMessage('No active editor found');
        return;
    }

    const selection = editor.selection;
    if (selection.isEmpty) {
        vscode.window.showErrorMessage('Please select text to replace');
        return;
    }

    const newText = await vscode.window.showInputBox({
        prompt: 'Enter replacement text',
        value: editor.document.getText(selection)
    });

    if (newText === undefined) {
        return;
    }

    await codeEditingManager.replaceText(editor, selection, newText);
}

async function handleInsertAtCursor() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showErrorMessage('No active editor found');
        return;
    }

    const text = await vscode.window.showInputBox({
        prompt: 'Enter text to insert',
        placeHolder: 'Text to insert at cursor position'
    });

    if (!text) {
        return;
    }

    await codeEditingManager.insertAtCursor(editor, text);
}

async function handleShowEditHistory() {
    const history = editHistoryManager.getHistory();
    
    if (history.length === 0) {
        vscode.window.showInformationMessage('No edit history available');
        return;
    }

    const items = history.map((entry, index) => ({
        label: `${entry.operation} - ${entry.fileName}`,
        description: entry.timestamp.toLocaleString(),
        detail: entry.description,
        entry
    }));

    const selected = await vscode.window.showQuickPick(items, {
        placeHolder: 'Select an edit to view details'
    });

    if (selected) {
        // Show detailed view of the edit
        const panel = vscode.window.createWebviewPanel(
            'editHistory',
            'Edit History Details',
            vscode.ViewColumn.Two,
            {}
        );

        panel.webview.html = generateEditHistoryHTML(selected.entry);
    }
}

async function showSearchResults(results: any[], title: string) {
    if (results.length === 0) {
        vscode.window.showInformationMessage('No results found');
        return;
    }

    const items = results.map(result => ({
        label: result.fileName,
        description: `Line ${result.line}`,
        detail: result.preview,
        result
    }));

    const selected = await vscode.window.showQuickPick(items, {
        placeHolder: title
    });

    if (selected) {
        // Open file and navigate to result
        const document = await vscode.workspace.openTextDocument(selected.result.uri);
        const editor = await vscode.window.showTextDocument(document);
        const position = new vscode.Position(selected.result.line - 1, selected.result.column || 0);
        editor.selection = new vscode.Selection(position, position);
        editor.revealRange(new vscode.Range(position, position));
    }
}

function generateEditHistoryHTML(entry: any): string {
    return `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Edit History</title>
            <style>
                body { font-family: var(--vscode-font-family); }
                .entry { margin: 20px; padding: 15px; border: 1px solid var(--vscode-panel-border); }
                .timestamp { color: var(--vscode-descriptionForeground); }
                .code { background: var(--vscode-textCodeBlock-background); padding: 10px; margin: 10px 0; }
            </style>
        </head>
        <body>
            <div class="entry">
                <h2>${entry.operation}</h2>
                <p><strong>File:</strong> ${entry.fileName}</p>
                <p class="timestamp"><strong>Time:</strong> ${entry.timestamp.toLocaleString()}</p>
                <p><strong>Description:</strong> ${entry.description}</p>
                ${entry.oldText ? `<div class="code"><strong>Old:</strong><br><pre>${entry.oldText}</pre></div>` : ''}
                ${entry.newText ? `<div class="code"><strong>New:</strong><br><pre>${entry.newText}</pre></div>` : ''}
            </div>
        </body>
        </html>
    `;
}

export function deactivate() {
    console.log('Cursor-Style Agent extension is deactivated');
}
