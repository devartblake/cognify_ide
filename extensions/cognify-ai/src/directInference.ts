/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import * as vscode from 'vscode';
import { DirectHttpProvider } from './providers/httpProviders';
import { SecretStorageCredentials } from './providers/credentials';
import { isProviderAllowed } from './providers/registry';
import { DIRECT_PROVIDER_IDS, type DirectProviderId } from './providers/contracts';
import { readPrivacySettings } from './routing';

/**
 * Signed-out, provider-native inference smoke path. This deliberately does
 * not involve vscode.lm, chatParticipants, or Copilot sign-in.
 *
 * No code context is implicitly attached. Responses are shown in an untitled
 * editor instead of being persisted in the routing log.
 */
export function registerDirectInference(context: vscode.ExtensionContext): vscode.Disposable {
	const credentials = new SecretStorageCredentials(context.secrets);
	return vscode.commands.registerCommand('cognify.ai.askDirectProvider', async () => {
		const selected = await vscode.window.showQuickPick(
			DIRECT_PROVIDER_IDS.map(id => ({ label: id === 'ollama' ? 'Ollama (local)' : id[0].toUpperCase() + id.slice(1), id })),
			{ title: 'Cognify: Select a direct AI provider', placeHolder: 'No GitHub Copilot account required' },
		);
		if (!selected) { return; }
		const id: DirectProviderId = selected.id;
		const provider = new DirectHttpProvider({ id, credentials });
		const privacy = readPrivacySettings();
		if (!isProviderAllowed(provider, { localOnly: privacy.localOnly || privacy.confidentialWorkspace })) {
			void vscode.window.showWarningMessage(vscode.l10n.t('Cloud AI is blocked by Cognify workspace privacy settings. Choose local Ollama.'));
			return;
		}
		if (id !== 'ollama' && !await credentials.configured(id)) {
			void vscode.window.showWarningMessage(vscode.l10n.t('Configure the direct provider API key first using Cognify: Configure Direct AI Provider.'));
			return;
		}
		const abort = new AbortController();
		try {
			const models = await vscode.window.withProgress(
				{ location: vscode.ProgressLocation.Notification, title: 'Cognify: Discovering direct AI models', cancellable: true },
				(_progress, token) => {
					const sub = token.onCancellationRequested(() => abort.abort());
					return provider.listModels(abort.signal).finally(() => sub.dispose());
				},
			);
			if (abort.signal.aborted) { return; }
			const model = await vscode.window.showQuickPick(
				models.map(model => ({ label: model.displayName, id: model.id })),
				{ title: 'Cognify: Select model', placeHolder: 'Choose a model available to your provider account' },
			);
			if (!model) { return; }
			const prompt = await vscode.window.showInputBox({
				title: 'Ask Cognify (Direct AI)',
				prompt: 'A text-only prompt sent to your selected provider. No source code is attached automatically.',
				placeHolder: 'Explain a programming concept',
				ignoreFocusOut: true,
				validateInput: text => text.length > 24000 ? 'Maximum 24,000 characters' : undefined,
			});
			if (!prompt?.trim()) { return; }
			let output = '';
			await vscode.window.withProgress(
				{ location: vscode.ProgressLocation.Notification, title: `Cognify: ${selected.label} · ${model.label}`, cancellable: true },
				async (_progress, token) => {
					const sub = token.onCancellationRequested(() => abort.abort());
					try {
						for await (const event of provider.stream({
							requestId: String(Date.now()),
							model: model.id,
							messages: [{ role: 'user', content: prompt }],
						}, abort.signal)) {
							if (event.type === 'text-delta') {
								output += event.text;
								if (output.length > 400000) { abort.abort(); break; }
							}
						}
					} finally { sub.dispose(); }
				},
			);
			if (output) {
				const doc = await vscode.workspace.openTextDocument({ language: 'markdown', content: output });
				await vscode.window.showTextDocument(doc, { preview: true });
			} else if (!abort.signal.aborted) {
				void vscode.window.showInformationMessage(vscode.l10n.t('The provider returned no text.'));
			}
		} catch {
			// No untrusted raw network error, response body, prompt or key enters logs.
			void vscode.window.showErrorMessage(vscode.l10n.t('Direct AI request failed. Verify your API key, selected model, provider status and network connectivity.'));
		}
	});
}
