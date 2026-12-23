/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import * as vscode from 'vscode';
import { searchCodeEvidence, type SearchPort } from './codeEvidence.ts';

/** Workspace API bridge; never depends on Copilot extension or indexed search tools. */
export function registerIndependentCodeSearch(): vscode.Disposable {
	return vscode.commands.registerCommand('cognify.ai.searchCodeEvidence', async (query?: string) => {
		if (!vscode.workspace.isTrusted) {
			void vscode.window.showWarningMessage(vscode.l10n.t('Trust the workspace before searching source code.'));
			return [];
		}
		const term = query ?? await vscode.window.showInputBox({ prompt: 'Find code evidence', placeHolder: 'Identifier or exact phrase' });
		if (!term) { return []; }
		const port: SearchPort = {
			async findFiles() {
				const uris = await vscode.workspace.findFiles('**/*', '{**/.git/**,**/node_modules/**,**/.venv/**,**/.env*,**/*.pem,**/*.key}', 200);
				return uris.map(uri => vscode.workspace.asRelativePath(uri, true));
			},
			async readFile(path) {
				const match = (vscode.workspace.workspaceFolders ?? []).find(folder => path.startsWith(folder.name + '/'));
				if (!match) { return ''; }
				const relative = path.slice(match.name.length + 1);
				if (relative.startsWith('/') || relative.split('/').includes('..')) { return ''; }
				const uri = vscode.Uri.joinPath(match.uri, relative);
				const doc = await vscode.workspace.openTextDocument(uri);
				return doc.getText();
			},
		};
		const results = await searchCodeEvidence(port, term, new AbortController().signal);
		const text = results.length ? results.map(hit => `${hit.path}:${hit.line}: ${hit.preview}`).join('\n') : 'No matching source evidence found within search limits.';
		const doc = await vscode.workspace.openTextDocument({ language: 'plaintext', content: text });
		await vscode.window.showTextDocument(doc, { preview: true });
		return results;
	});
}
