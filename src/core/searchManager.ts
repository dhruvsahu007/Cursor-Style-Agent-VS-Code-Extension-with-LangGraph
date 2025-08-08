import * as vscode from 'vscode';
import * as path from 'path';

export interface SearchResult {
    uri: vscode.Uri;
    fileName: string;
    line: number;
    column: number;
    preview: string;
    match: string;
}

export interface SymbolResult {
    symbol: vscode.SymbolInformation;
    preview: string;
    fileName: string;
    line: number;
    column: number;
    uri: vscode.Uri;
}

export class SearchManager {
    
    /**
     * Semantic code search using VS Code's symbol provider
     */
    async semanticSearch(query: string): Promise<SymbolResult[]> {
        try {
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (!workspaceFolders || workspaceFolders.length === 0) {
                throw new Error('No workspace folder found');
            }

            const results: SymbolResult[] = [];
            const searchQuery = query.toLowerCase();

            // Search workspace symbols
            const symbols = await vscode.commands.executeCommand<vscode.SymbolInformation[]>(
                'vscode.executeWorkspaceSymbolProvider',
                query
            );

            if (symbols) {
                for (const symbol of symbols) {
                    const document = await vscode.workspace.openTextDocument(symbol.location.uri);
                    const line = symbol.location.range.start.line;
                    const lineText = document.lineAt(line).text;
                    
                    results.push({
                        symbol,
                        preview: lineText.trim(),
                        fileName: path.basename(symbol.location.uri.fsPath),
                        line: line + 1,
                        column: symbol.location.range.start.character,
                        uri: symbol.location.uri
                    });
                }
            }

            // Also search document symbols in open editors
            for (const editor of vscode.window.visibleTextEditors) {
                const documentSymbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
                    'vscode.executeDocumentSymbolProvider',
                    editor.document.uri
                );

                if (documentSymbols) {
                    this.searchDocumentSymbols(documentSymbols, searchQuery, editor.document, results);
                }
            }

            return results;
        } catch (error) {
            console.error('Semantic search error:', error);
            throw error;
        }
    }

    private searchDocumentSymbols(
        symbols: vscode.DocumentSymbol[],
        query: string,
        document: vscode.TextDocument,
        results: SymbolResult[],
        depth: number = 0
    ): void {
        for (const symbol of symbols) {
            if (symbol.name.toLowerCase().includes(query) || 
                symbol.detail?.toLowerCase().includes(query)) {
                
                const line = symbol.range.start.line;
                const lineText = document.lineAt(line).text;
                
                results.push({
                    symbol: {
                        name: symbol.name,
                        kind: symbol.kind,
                        location: new vscode.Location(document.uri, symbol.range),
                        containerName: symbol.detail || ''
                    },
                    preview: lineText.trim(),
                    fileName: path.basename(document.uri.fsPath),
                    line: line + 1,
                    column: symbol.range.start.character,
                    uri: document.uri
                });
            }

            // Recursively search child symbols
            if (symbol.children && symbol.children.length > 0) {
                this.searchDocumentSymbols(symbol.children, query, document, results, depth + 1);
            }
        }
    }

    /**
     * Regex-based code search tool
     */
    async regexSearch(pattern: string, options?: {
        includePattern?: string;
        excludePattern?: string;
        maxResults?: number;
    }): Promise<SearchResult[]> {
        try {
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (!workspaceFolders || workspaceFolders.length === 0) {
                throw new Error('No workspace folder found');
            }

            const results: SearchResult[] = [];
            const regex = new RegExp(pattern, 'gi');
            const maxResults = options?.maxResults || 100;

            // Define file patterns
            const includePattern = options?.includePattern || '**/*.{ts,js,tsx,jsx,py,java,cpp,c,h,cs,php,rb,go,rs}';
            const excludePattern = options?.excludePattern || '**/node_modules/**';

            // Find files matching pattern
            const files = await vscode.workspace.findFiles(includePattern, excludePattern, maxResults * 2);

            for (const file of files) {
                if (results.length >= maxResults) {
                    break;
                }

                try {
                    const document = await vscode.workspace.openTextDocument(file);
                    const text = document.getText();
                    const lines = text.split('\\n');

                    for (let i = 0; i < lines.length; i++) {
                        const line = lines[i];
                        const matches = line.matchAll(regex);

                        for (const match of matches) {
                            if (results.length >= maxResults) {
                                break;
                            }

                            results.push({
                                uri: file,
                                fileName: path.basename(file.fsPath),
                                line: i + 1,
                                column: match.index || 0,
                                preview: line.trim(),
                                match: match[0]
                            });
                        }

                        if (results.length >= maxResults) {
                            break;
                        }
                    }
                } catch (error) {
                    console.error(`Error processing file ${file.fsPath}:`, error);
                }
            }

            return results;
        } catch (error) {
            console.error('Regex search error:', error);
            throw error;
        }
    }

    /**
     * Search for text in current file
     */
    async searchInCurrentFile(
        editor: vscode.TextEditor,
        searchText: string,
        useRegex: boolean = false
    ): Promise<SearchResult[]> {
        try {
            const document = editor.document;
            const text = document.getText();
            const results: SearchResult[] = [];

            let pattern: RegExp;
            if (useRegex) {
                pattern = new RegExp(searchText, 'gi');
            } else {
                pattern = new RegExp(searchText.replace(/[.*+?^${}()|[\\]\\]/g, '\\\\$&'), 'gi');
            }

            const lines = text.split('\\n');
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                const matches = line.matchAll(pattern);

                for (const match of matches) {
                    results.push({
                        uri: document.uri,
                        fileName: path.basename(document.uri.fsPath),
                        line: i + 1,
                        column: match.index || 0,
                        preview: line.trim(),
                        match: match[0]
                    });
                }
            }

            return results;
        } catch (error) {
            console.error('Search in file error:', error);
            throw error;
        }
    }

    /**
     * Find references to a symbol
     */
    async findReferences(
        editor: vscode.TextEditor,
        position: vscode.Position
    ): Promise<SearchResult[]> {
        try {
            const locations = await vscode.commands.executeCommand<vscode.Location[]>(
                'vscode.executeReferenceProvider',
                editor.document.uri,
                position
            );

            const results: SearchResult[] = [];

            if (locations) {
                for (const location of locations) {
                    const document = await vscode.workspace.openTextDocument(location.uri);
                    const line = location.range.start.line;
                    const lineText = document.lineAt(line).text;

                    results.push({
                        uri: location.uri,
                        fileName: path.basename(location.uri.fsPath),
                        line: line + 1,
                        column: location.range.start.character,
                        preview: lineText.trim(),
                        match: document.getText(location.range)
                    });
                }
            }

            return results;
        } catch (error) {
            console.error('Find references error:', error);
            throw error;
        }
    }

    /**
     * Find definition of a symbol
     */
    async findDefinition(
        editor: vscode.TextEditor,
        position: vscode.Position
    ): Promise<SearchResult[]> {
        try {
            const locations = await vscode.commands.executeCommand<vscode.Location[]>(
                'vscode.executeDefinitionProvider',
                editor.document.uri,
                position
            );

            const results: SearchResult[] = [];

            if (locations) {
                for (const location of locations) {
                    const document = await vscode.workspace.openTextDocument(location.uri);
                    const line = location.range.start.line;
                    const lineText = document.lineAt(line).text;

                    results.push({
                        uri: location.uri,
                        fileName: path.basename(location.uri.fsPath),
                        line: line + 1,
                        column: location.range.start.character,
                        preview: lineText.trim(),
                        match: document.getText(location.range)
                    });
                }
            }

            return results;
        } catch (error) {
            console.error('Find definition error:', error);
            throw error;
        }
    }

    /**
     * Advanced search with multiple criteria
     */
    async advancedSearch(criteria: {
        text?: string;
        regex?: string;
        filePattern?: string;
        symbolKind?: vscode.SymbolKind;
        maxResults?: number;
    }): Promise<SearchResult[]> {
        const results: SearchResult[] = [];
        const maxResults = criteria.maxResults || 50;

        try {
            // Text/Regex search
            if (criteria.text || criteria.regex) {
                const pattern = criteria.regex || criteria.text!;
                const textResults = await this.regexSearch(pattern, {
                    includePattern: criteria.filePattern,
                    maxResults: Math.floor(maxResults / 2)
                });
                results.push(...textResults);
            }

            // Symbol search
            if (criteria.text && criteria.symbolKind !== undefined) {
                const symbolResults = await this.semanticSearch(criteria.text);
                const filteredSymbolResults = symbolResults.filter(result => 
                    result.symbol.kind === criteria.symbolKind
                ).map(symbolResult => ({
                    uri: symbolResult.uri,
                    fileName: symbolResult.fileName,
                    line: symbolResult.line,
                    column: symbolResult.column,
                    preview: symbolResult.preview,
                    match: symbolResult.symbol.name
                }));
                results.push(...filteredSymbolResults.slice(0, Math.floor(maxResults / 2)));
            }

            // Remove duplicates based on uri and line
            const uniqueResults = results.filter((result, index, self) => 
                index === self.findIndex(r => 
                    r.uri.toString() === result.uri.toString() && r.line === result.line
                )
            );

            return uniqueResults.slice(0, maxResults);
        } catch (error) {
            console.error('Advanced search error:', error);
            throw error;
        }
    }
}
