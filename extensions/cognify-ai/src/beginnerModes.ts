/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

// The beginner modes' entry points (Sprint 5, S5-07 to S5-09; decisions D3 and D4): Fix with
// Cognify on errors and failed tasks, Explain with Cognify and Review with Cognify on a selection,
// and Guide Me. Each one
// opens the Cognify AI panel with the request filled in and the code attached. Nothing is sent
// until the user sends it, and nothing is changed or run until the user acts on the answer.

import * as vscode from 'vscode';
import { TASK_TYPE } from './environmentTasks';
import type { NativeAssistantRequest } from './nativeAssistantProtocol';
import type { ContextMaterial } from './rolePrompts';

export const FIX_DIAGNOSTIC_COMMAND = 'cognify.fixDiagnostic';

/** Lines of code around a problem that Fix It attaches, on each side. */
const CONTEXT_LINES = 15;

/** Opens the Cognify AI panel with a request. */
export type OpenAssistant = (request: NativeAssistantRequest) => void;

type AttachableDocument = Pick<vscode.TextDocument, 'uri' | 'getText'>;
type ProblemDocument = AttachableDocument & Pick<vscode.TextDocument, 'lineCount'>;

/** A range of a document as attached code, labelled with its file and lines. */
function attach(document: AttachableDocument, range: vscode.Range): ContextMaterial {
	const path = vscode.workspace.asRelativePath(document.uri, false);
	return { label: `${path}:${range.start.line + 1}-${range.end.line + 1}`, text: document.getText(range), path };
}

/** The lines around a problem. */
function around(document: ProblemDocument, range: vscode.Range): ContextMaterial {
	const start = Math.max(0, range.start.line - CONTEXT_LINES);
	const end = Math.min(document.lineCount - 1, range.end.line + CONTEXT_LINES);
	return attach(document, new vscode.Range(start, 0, end, Number.MAX_SAFE_INTEGER));
}

/** The request Fix with Cognify opens the panel with. Exported for tests. */
export function fixRequest(document: ProblemDocument, diagnostic: Pick<vscode.Diagnostic, 'message' | 'range' | 'source' | 'code'>): NativeAssistantRequest {
	const where = vscode.workspace.asRelativePath(document.uri, false);
	const code = typeof diagnostic.code === 'object' ? diagnostic.code.value : diagnostic.code;
	const origin = [diagnostic.source, code].filter(part => part !== undefined && part !== '').join(' ');
	return {
		mode: 'fix',
		prompt: vscode.l10n.t('{0} at line {1} of {2}', origin ? `${diagnostic.message} (${origin})` : diagnostic.message, diagnostic.range.start.line + 1, where),
		material: around(document, diagnostic.range),
	};
}

/** Offers "Fix with Cognify" on errors and warnings. */
class FixWithCognifyProvider implements vscode.CodeActionProvider {
	static readonly kinds = [vscode.CodeActionKind.QuickFix];

	provideCodeActions(document: vscode.TextDocument, _range: vscode.Range, context: vscode.CodeActionContext): vscode.CodeAction[] {
		return context.diagnostics
			.filter(d => d.severity === vscode.DiagnosticSeverity.Error || d.severity === vscode.DiagnosticSeverity.Warning)
			.slice(0, 1)
			.map(diagnostic => {
				const action = new vscode.CodeAction(vscode.l10n.t('Fix with Cognify'), vscode.CodeActionKind.QuickFix);
				action.diagnostics = [diagnostic];
				action.command = { command: FIX_DIAGNOSTIC_COMMAND, title: action.title, arguments: [document.uri, diagnostic] };
				return action;
			});
	}
}

/** The request Explain with Cognify opens the panel with: the selection, or the error under the cursor. Exported for tests. */
export function explainRequest(editor: Pick<vscode.TextEditor, 'document' | 'selection'> | undefined): NativeAssistantRequest {
	if (!editor) {
		return { mode: 'explain', prompt: '' };
	}
	const selection = editor.selection;
	const diagnostic = vscode.languages.getDiagnostics(editor.document.uri).find(d => d.range.contains(selection.active));
	if (selection.isEmpty && diagnostic) {
		return { mode: 'explain', prompt: vscode.l10n.t('What does this error mean: {0}', diagnostic.message), material: around(editor.document, diagnostic.range) };
	}
	const range = selection.isEmpty ? editor.document.lineAt(selection.active.line).range : selection;
	return { mode: 'explain', prompt: vscode.l10n.t('Explain this code.'), material: attach(editor.document, range) };
}

/** The request Review with Cognify opens the panel with: the selection, or the whole file. Exported for tests. */
export function reviewRequest(editor: Pick<vscode.TextEditor, 'document' | 'selection'> | undefined): NativeAssistantRequest {
	if (!editor) {
		return { mode: 'review', prompt: '' };
	}
	const document = editor.document;
	const range = editor.selection.isEmpty ? new vscode.Range(0, 0, Math.max(0, document.lineCount - 1), Number.MAX_SAFE_INTEGER) : editor.selection;
	return { mode: 'review', prompt: vscode.l10n.t('Review this code.'), material: attach(document, range) };
}

/** Offers Fix It when a project command (`cognify` task) fails. */
function watchFailedTasks(open: OpenAssistant): vscode.Disposable {
	return vscode.tasks.onDidEndTaskProcess(async e => {
		const task = e.execution.task;
		// `run` ends when the user stops it, with any exit code: only build, test and install count as failures.
		if (task.definition.type !== TASK_TYPE || task.name === 'run' || !e.exitCode) {
			return;
		}
		const fix = vscode.l10n.t('Fix with Cognify');
		const answer = await vscode.window.showWarningMessage(vscode.l10n.t('The {0} command failed (exit code {1}).', task.name, e.exitCode), fix);
		if (answer === fix) {
			// The user pastes the terminal's error after this line.
			open({ mode: 'fix', prompt: `${vscode.l10n.t('The `{0}` command failed with exit code {1}. The error from the terminal:', `cognify: ${task.name}`, e.exitCode)} ` });
		}
	});
}

export function registerBeginnerModes(open: OpenAssistant): vscode.Disposable {
	return vscode.Disposable.from(
		vscode.languages.registerCodeActionsProvider({ scheme: 'file' }, new FixWithCognifyProvider(), { providedCodeActionKinds: FixWithCognifyProvider.kinds }),
		vscode.commands.registerCommand(FIX_DIAGNOSTIC_COMMAND, async (uri: vscode.Uri, diagnostic: vscode.Diagnostic) => {
			open(fixRequest(await vscode.workspace.openTextDocument(uri), diagnostic));
		}),
		vscode.commands.registerCommand('cognify.explainSelection', () => open(explainRequest(vscode.window.activeTextEditor))),
		vscode.commands.registerCommand('cognify.reviewSelection', () => open(reviewRequest(vscode.window.activeTextEditor))),
		vscode.commands.registerCommand('cognify.guideMe', () => open({ mode: 'guide', prompt: '' })),
		watchFailedTasks(open),
	);
}
