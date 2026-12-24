/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import * as vscode from 'vscode';
import { DIRECT_PROVIDER_IDS, type DirectProviderId } from './providers/contracts';
import { SecretStorageCredentials } from './providers/credentials';

const PROVIDER_LABELS: Record<DirectProviderId, string> = {
	openai: 'OpenAI',
	anthropic: 'Anthropic',
	gemini: 'Google Gemini',
	ollama: 'Ollama (local; key optional)',
};

async function chooseProvider(): Promise<DirectProviderId | undefined> {
	const choices = DIRECT_PROVIDER_IDS.map(id => ({ label: PROVIDER_LABELS[id], id }));
	return (await vscode.window.showQuickPick(choices, { title: 'Cognify AI provider', placeHolder: 'Choose a provider' }))?.id;
}

/**
 * User-action-only setup commands. Never echo keys to messages or logs.
 * Credentials live in the extension host's SecretStorage, not settings.json.
 */
export function registerDirectProviderSetup(context: vscode.ExtensionContext): vscode.Disposable {
	const credentials = new SecretStorageCredentials(context.secrets);
	return vscode.Disposable.from(
		vscode.commands.registerCommand('cognify.ai.configureDirectProvider', async () => {
			const id = await chooseProvider();
			if (!id) { return; }
			if (id === 'ollama') {
				vscode.window.showInformationMessage(vscode.l10n.t('Ollama runs on this machine and needs no API key.'));
				return;
			}
			const value = await vscode.window.showInputBox({
				title: `Configure ${PROVIDER_LABELS[id]}`,
				prompt: 'Enter the provider API key. It is stored in Cognify IDE SecretStorage, not workspace settings.',
				password: true,
				ignoreFocusOut: true,
				validateInput: text => !text || text.trim() !== text || /[\r\n]/.test(text) ? 'Enter an API key without whitespace at either end.' : undefined,
			});
			if (value === undefined) { return; }
			await credentials.store(id, value);
			vscode.window.showInformationMessage(vscode.l10n.t('{0} key saved securely. Use Cognify: Ask Direct AI (No Copilot) to try it.', PROVIDER_LABELS[id]));
		}),
		vscode.commands.registerCommand('cognify.ai.revokeDirectProvider', async () => {
			const id = await chooseProvider();
			if (!id) { return; }
			await credentials.delete(id);
			vscode.window.showInformationMessage(`${PROVIDER_LABELS[id]} key removed from Cognify secure storage.`);
		}),
		vscode.commands.registerCommand('cognify.ai.directProviderStatus', async () => {
			const items = await Promise.all(DIRECT_PROVIDER_IDS.map(async id => ({
				label: PROVIDER_LABELS[id],
				description: id === 'ollama' ? vscode.l10n.t('Local; no key needed') : (await credentials.configured(id) ? 'Key configured' : 'Key missing'),
			})));
			await vscode.window.showQuickPick(items, { title: 'Cognify direct provider setup', placeHolder: vscode.l10n.t('Which providers have a key stored') });
		}),
	);
}
