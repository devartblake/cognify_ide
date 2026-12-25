/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import * as assert from 'assert';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import 'mocha';
import { tmpdir } from 'os';
import { join } from 'path';
import * as vscode from 'vscode';
import { explainRequest, FIX_DIAGNOSTIC_COMMAND, fixRequest, reviewRequest } from '../beginnerModes';

suite('Fix with Cognify and Explain with Cognify (S5-08, S5-09)', () => {
	test('an error offers Fix with Cognify, whose request for the Cognify AI panel names the error and attaches the code around it; nothing is edited', async () => {
		// The code action provider is registered when the extension activates.
		await vscode.extensions.getExtension('vscode.cognify-ai')!.activate();
		const dir = mkdtempSync(join(tmpdir(), 'cognify-fix-'));
		const file = join(dir, 'main.py');
		const source = Array.from({ length: 40 }, (_, i) => i === 19 ? 'print(x)' : `# line ${i + 1}`).join('\n');
		writeFileSync(file, source);
		const diagnostics = vscode.languages.createDiagnosticCollection('cognify-test');
		try {
			const document = await vscode.workspace.openTextDocument(file);
			const diagnostic = new vscode.Diagnostic(new vscode.Range(19, 6, 19, 7), 'name \'x\' is not defined', vscode.DiagnosticSeverity.Error);
			diagnostic.source = 'Pylance';
			diagnostics.set(document.uri, [diagnostic]);
			// Diagnostics reach the code action context through the marker service, asynchronously.
			for (let i = 0; i < 50 && !vscode.languages.getDiagnostics(document.uri).length; i++) {
				await new Promise(resolve => setTimeout(resolve, 100));
			}
			const actions = await vscode.commands.executeCommand<vscode.CodeAction[]>('vscode.executeCodeActionProvider', document.uri, diagnostic.range, vscode.CodeActionKind.QuickFix.value);
			const fix = actions.find(action => action.title === 'Fix with Cognify');
			const request = fixRequest(document, diagnostic);
			const where = vscode.workspace.asRelativePath(document.uri, false);
			assert.deepStrictEqual({
				offered: fix?.command?.command,
				request: [request.mode, request.prompt],
				attached: [request.material?.label, request.material?.path, request.material?.text.split('\n').length, request.material?.text.includes('print(x)')],
				unchanged: readFileSync(file, 'utf8') === source && !document.isDirty,
			}, {
				offered: FIX_DIAGNOSTIC_COMMAND,
				request: ['fix', 'name \'x\' is not defined (Pylance) at line 20 of ' + where],
				attached: [where + ':5-35', where, 31, true],
				unchanged: true,
			});
		} finally {
			diagnostics.dispose();
			await vscode.commands.executeCommand('workbench.action.closeAllEditors');
			rmSync(dir, { recursive: true, force: true });
		}
	});

	test('Explain with Cognify and Review with Cognify attach the selection; with none, Explain takes the line and Review the file', async () => {
		const dir = mkdtempSync(join(tmpdir(), 'cognify-explain-'));
		const file = join(dir, 'main.py');
		writeFileSync(file, 'import os\n\ndef home():\n    return os.getcwd()\n');
		try {
			const editor = await vscode.window.showTextDocument(await vscode.workspace.openTextDocument(file));
			const where = vscode.workspace.asRelativePath(editor.document.uri, false);
			const summary = (request: ReturnType<typeof explainRequest>) => [request.mode, request.prompt, request.material?.label, request.material?.text];
			editor.selection = new vscode.Selection(2, 0, 3, 23);
			const selected = [summary(explainRequest(editor)), summary(reviewRequest(editor))];
			editor.selection = new vscode.Selection(0, 3, 0, 3);
			const bare = [summary(explainRequest(editor)), summary(reviewRequest(editor))];
			assert.deepStrictEqual({ selected, bare, noEditor: [summary(explainRequest(undefined)), summary(reviewRequest(undefined))] }, {
				selected: [
					['explain', 'Explain this code.', where + ':3-4', 'def home():\n    return os.getcwd()'],
					['review', 'Review this code.', where + ':3-4', 'def home():\n    return os.getcwd()'],
				],
				bare: [
					['explain', 'Explain this code.', where + ':1-1', 'import os'],
					['review', 'Review this code.', where + ':1-5', 'import os\n\ndef home():\n    return os.getcwd()\n'],
				],
				noEditor: [['explain', '', undefined, undefined], ['review', '', undefined, undefined]],
			});
		} finally {
			await vscode.commands.executeCommand('workbench.action.closeAllEditors');
			rmSync(dir, { recursive: true, force: true });
		}
	});
});
