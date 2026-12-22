/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { randomBytes } from 'node:crypto';
import * as vscode from 'vscode';
import type { CognifyRouter } from './routing';
import { parseNativeAssistantMessage, renderNativeAssistantHtml, type NativeAssistantMessage } from './nativeAssistantProtocol';

const VIEW_TYPE = 'cognify.nativeAssistant';

class NativeAssistant implements vscode.Disposable {
	private panel: vscode.WebviewPanel | undefined;
	private cancellation: vscode.CancellationTokenSource | undefined;
	private running = false;

	constructor(private readonly router: CognifyRouter) { }

	show(): void {
		if (this.panel) {
			this.panel.reveal();
			return;
		}
		const panel = vscode.window.createWebviewPanel(VIEW_TYPE, vscode.l10n.t('Cognify AI'), vscode.ViewColumn.Beside, {
			enableScripts: true,
			retainContextWhenHidden: true,
			localResourceRoots: [],
		});
		this.panel = panel;
		panel.webview.html = renderNativeAssistantHtml(randomBytes(16).toString('hex'), panel.webview.cspSource);
		panel.onDidDispose(() => {
			this.cancellation?.cancel();
			this.cancellation?.dispose();
			this.cancellation = undefined;
			this.panel = undefined;
		});
		panel.webview.onDidReceiveMessage(message => void this.handle(message, panel));
	}

	private async handle(raw: unknown, panel: vscode.WebviewPanel): Promise<void> {
		const msg = parseNativeAssistantMessage(raw);
		if (!msg || this.panel !== panel) {
			return;
		}
		if (msg.type === 'checkSetup') {
			await vscode.commands.executeCommand('cognify.ai.checkSetup');
			return;
		}
		if (msg.type === 'cancel') {
			this.cancellation?.cancel();
			return;
		}
		if (this.running) {
			return;
		}
		this.running = true;
		const source = new vscode.CancellationTokenSource();
		this.cancellation = source;
		try {
			await this.respond(msg, panel, source.token);
		} finally {
			this.running = false;
			if (this.cancellation === source) {
				this.cancellation = undefined;
			}
			source.dispose();
			await panel.webview.postMessage({ type: 'done' });
		}
	}

	private async respond(message: Extract<NativeAssistantMessage, { type: 'submit' }>, panel: vscode.WebviewPanel, token: vscode.CancellationToken): Promise<void> {
		try {
			const task = message.mode === 'plan' ? 'architecture' : 'chat';
			const question = message.mode === 'plan' ?
				`Create a read-only, numbered implementation plan. Do not execute tools or edit files.\n\n${message.prompt}` : message.prompt;
			const result = await this.router.route({
				task,
				role: message.mode === 'plan' ? 'planner' : 'tutor',
				messages: [vscode.LanguageModelChatMessage.User(question)],
				justification: vscode.l10n.t('Cognify AI sends the requested text to the selected AI provider.'),
			}, token);
			if (!result.route.value) {
				await panel.webview.postMessage({ type: 'status', text: result.route.reason + ' Use Check AI Setup to configure an available model.' });
				return;
			}
			await panel.webview.postMessage({ type: 'status', text: 'Response streaming…' });
			for await (const fragment of result.route.value.text) {
				if (token.isCancellationRequested || this.panel !== panel) {
					break;
				}
				await panel.webview.postMessage({ type: 'delta', text: fragment });
			}
			await panel.webview.postMessage({ type: 'status', text: token.isCancellationRequested ? 'Cancelled' : 'Complete' });
		} catch {
			// Do not expose provider exception bodies (which may contain credentials or prompts).
			await panel.webview.postMessage({ type: 'status', text: token.isCancellationRequested ? 'Cancelled' : 'Request failed. Check AI Setup and the routing log.' });
		}
	}

	dispose(): void {
		this.cancellation?.cancel();
		this.panel?.dispose();
		this.cancellation?.dispose();
	}
}

/** Independent editor-owned UI; legacy @cognify commands remain during migration. */
export function registerNativeAssistant(router: CognifyRouter): vscode.Disposable {
	const view = new NativeAssistant(router);
	return vscode.Disposable.from(view, vscode.commands.registerCommand('cognify.ai.openNativeAssistant', () => view.show()));
}
