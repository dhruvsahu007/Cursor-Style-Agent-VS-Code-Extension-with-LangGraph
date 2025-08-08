import * as vscode from 'vscode';

export interface EditHistoryEntry {
    operation: string;
    fileName: string;
    timestamp: Date;
    description: string;
    oldText?: string;
    newText?: string;
    position?: vscode.Position | vscode.Range;
}

export class EditHistoryManager {
    private history: EditHistoryEntry[] = [];
    private maxEntries: number;
    private context: vscode.ExtensionContext;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
        this.maxEntries = vscode.workspace.getConfiguration('cursor-agent').get('maxHistoryEntries', 100);
        this.loadHistory();
    }

    addEntry(entry: EditHistoryEntry): void {
        this.history.unshift(entry);
        
        // Limit history size
        if (this.history.length > this.maxEntries) {
            this.history = this.history.slice(0, this.maxEntries);
        }
        
        this.saveHistory();
    }

    getHistory(): EditHistoryEntry[] {
        return [...this.history];
    }

    getHistoryForFile(fileName: string): EditHistoryEntry[] {
        return this.history.filter(entry => entry.fileName === fileName);
    }

    clearHistory(): void {
        this.history = [];
        this.saveHistory();
    }

    private loadHistory(): void {
        try {
            const savedHistory = this.context.globalState.get<EditHistoryEntry[]>('editHistory', []);
            this.history = savedHistory.map(entry => ({
                ...entry,
                timestamp: new Date(entry.timestamp)
            }));
        } catch (error) {
            console.error('Failed to load edit history:', error);
            this.history = [];
        }
    }

    private saveHistory(): void {
        try {
            this.context.globalState.update('editHistory', this.history);
        } catch (error) {
            console.error('Failed to save edit history:', error);
        }
    }

    exportHistory(): string {
        return JSON.stringify(this.history, null, 2);
    }

    importHistory(historyJson: string): boolean {
        try {
            const imported = JSON.parse(historyJson) as EditHistoryEntry[];
            this.history = imported.map(entry => ({
                ...entry,
                timestamp: new Date(entry.timestamp)
            }));
            this.saveHistory();
            return true;
        } catch (error) {
            console.error('Failed to import history:', error);
            return false;
        }
    }

    getStats(): {
        totalEdits: number;
        editsByType: Record<string, number>;
        editsByFile: Record<string, number>;
    } {
        const stats = {
            totalEdits: this.history.length,
            editsByType: {} as Record<string, number>,
            editsByFile: {} as Record<string, number>
        };

        for (const entry of this.history) {
            // Count by operation type
            stats.editsByType[entry.operation] = (stats.editsByType[entry.operation] || 0) + 1;
            
            // Count by file
            const fileName = entry.fileName.split(/[\\\/]/).pop() || entry.fileName;
            stats.editsByFile[fileName] = (stats.editsByFile[fileName] || 0) + 1;
        }

        return stats;
    }
}
