/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { randomBytes } from 'node:crypto';
import * as vscode from 'vscode';
import { assessDirectPrivacy, DirectAssistantService, type DirectAssistantContext, type DirectAssistantSelection } from './directAssistantService';
import { DirectHttpProvider } from './providers/httpProviders';
import { SecretStorageCredentials } from './providers/credentials';
import { DIRECT_PROVIDER_IDS, DIRECT_PROVIDER_LABELS, directProviderLabel, type DirectProviderId } from './providers/contracts';
import { DirectProviderRegistry, type ProviderAccessPolicy } from './providers/registry';
import { readPrivacySettings, readRoutingSettings } from './routing';
import { parseNativeAssistantMessage, renderNativeAssistantHtml, type NativeAssistantMessage, type NativeAssistantRequest } from './nativeAssistantProtocol';
import type { ContextMaterial } from './rolePrompts';

/** The most attached code the panel takes; longer code is cut, and the panel shows what is left. */
const MAX_ATTACHMENT_CHARS = 60_000;

/** How the project is run and tested, from Project Cognition; `undefined` when unknown. */
export type ProjectFactsProvider = (token: vscode.CancellationToken) => Promise<string | undefined>;

const VIEW_TYPE = 'cognify.nativeAssistant';

/**
 * What the panel says when a request failed, by the kind of failure. The kind is all that is
 * known here: the provider's own error text never reaches the panel.
 */
function failureStatus(provider: string, reason: string | undefined): string {
	switch (reason) {
		case 'auth':
			return vscode.l10n.t('{0} did not accept the key. Check it with Configure Provider.', provider);
		case 'rate-limited':
		case 'quota-exhausted':
			return vscode.l10n.t('{0} refused the request: too many requests, or the account has no credit or quota left. Check the plan and billing of the account the key belongs to, or try again later.', provider);
		case 'not-found':
			return vscode.l10n.t('{0} does not have this model, or your key cannot use it. Use Change Model to choose another.', provider);
		case 'invalid-request':
			return vscode.l10n.t('{0} rejected the request for this model. It may not be a chat model. Use Change Model to choose another.', provider);
		case 'context-too-large':
			return vscode.l10n.t('The request is too long for this model. Shorten the prompt or remove the attachment.');
		case 'unavailable':
			return vscode.l10n.t('{0} could not be reached, or stopped answering. Check your connection and try again.', provider);
		case 'policy-blocked-or-unavailable':
			return vscode.l10n.t('Nothing was sent. This provider is blocked by Cognify privacy or routing policy.');
		default:
			return vscode.l10n.t('The request to {0} failed. Check the key, the model and your connection.', provider);
	}
}

class NativeAssistant implements vscode.Disposable {
	private panel: vscode.WebviewPanel | undefined;
	private cancellation: vscode.CancellationTokenSource | undefined;
	private running = false;
	private selection: DirectAssistantSelection | undefined;
	private readonly service: DirectAssistantService;
	private readonly credentials: SecretStorageCredentials;
	private readonly projectFacts: ProjectFactsProvider;
	/** The code the panel shows as attached. Kept here, so what is sent is what was attached, whatever the page says. */
	private attachment: ContextMaterial | undefined;
	/** A request from an editor command that the page has not shown yet. */
	private pending: NativeAssistantRequest | undefined;
	private ready = false;

	constructor(context: vscode.ExtensionContext, projectFacts: ProjectFactsProvider) {
		this.projectFacts = projectFacts;
		this.credentials = new SecretStorageCredentials(context.secrets);
		const registry = new DirectProviderRegistry();
		for (const id of DIRECT_PROVIDER_IDS) {
			registry.register(new DirectHttpProvider({ id, credentials: this.credentials }));
		}
		this.service = new DirectAssistantService(registry);
	}

	/** Open the panel; with a request, show its mode, prompt and attached code for the user to send. */
	show(request?: NativeAssistantRequest): void {
		if (request) {
			this.pending = request.material ? { ...request, material: { ...request.material, text: request.material.text.slice(0, MAX_ATTACHMENT_CHARS) } } : request;
		}
		if (this.panel) {
			this.panel.reveal();
			void this.showPending();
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
			this.selection = undefined;
			this.panel = undefined;
			this.attachment = undefined;
			this.pending = undefined;
			this.ready = false;
		});
		panel.webview.onDidReceiveMessage(message => void this.handle(message, panel));
	}

	/** Hand the pending request to the page, once the page listens. Not while a request runs: its inputs are locked. */
	private async showPending(): Promise<void> {
		const request = this.pending;
		if (!request || !this.panel || !this.ready || this.running) {
			return;
		}
		this.pending = undefined;
		this.attachment = request.material;
		await this.panel.webview.postMessage({ type: 'request', mode: request.mode, prompt: request.prompt, attachment: request.material && { label: request.material.label, text: request.material.text } });
	}

	private policy(): ProviderAccessPolicy {
		const privacy = readPrivacySettings();
		const routing = readRoutingSettings();
		return {
			localOnly: privacy.localOnly || privacy.confidentialWorkspace,
			disabledProviderIds: routing.disabledVendors,
		};
	}

	private async selectModel(signal: AbortSignal): Promise<DirectAssistantSelection | undefined> {
		const policy = this.policy();
		const provider = await vscode.window.showQuickPick(
			DIRECT_PROVIDER_IDS.map(id => ({ id, label: DIRECT_PROVIDER_LABELS[id] })),
			{ title: 'Cognify AI: Choose direct provider', placeHolder: 'No GitHub Copilot account required' },
		);
		if (!provider || signal.aborted) { return; }
		const providerId: DirectProviderId = provider.id;
		if (policy.disabledProviderIds?.has(providerId) || (policy.localOnly && providerId !== 'ollama')) {
			void vscode.window.showWarningMessage(vscode.l10n.t('This provider is blocked by Cognify privacy or routing policy.'));
			return;
		}
		if (providerId !== 'ollama' && !await this.credentials.configured(providerId)) {
			void vscode.window.showWarningMessage(vscode.l10n.t('Configure this provider key using Cognify: Configure Direct AI Provider.'));
			return;
		}
		const models = await this.service.models(providerId, policy, signal);
		if (signal.aborted) { return; }
		const model = await vscode.window.showQuickPick(
			models.map(item => ({ id: item.id, label: item.displayName })),
			{ title: 'Cognify AI: Choose model', placeHolder: models.length ? 'Choose an available model' : 'No available models detected' },
		);
		return model && !signal.aborted ? { providerId, modelId: model.id } : undefined;
	}

	private async handle(raw: unknown, panel: vscode.WebviewPanel): Promise<void> {
		const msg = parseNativeAssistantMessage(raw);
		if (!msg || this.panel !== panel) { return; }
		if (msg.type === 'checkSetup') {
			await vscode.commands.executeCommand('cognify.ai.configureDirectProvider');
			return;
		}
		if (msg.type === 'cancel') {
			this.cancellation?.cancel();
			return;
		}
		if (msg.type === 'ready') {
			this.ready = true;
			await this.showPending();
			return;
		}
		if (msg.type === 'removeAttachment') {
			this.attachment = undefined;
			return;
		}
		if (msg.type === 'changeProvider') {
			if (!this.running) {
				this.selection = undefined;
				await panel.webview.postMessage({ type: 'selectionCleared' });
				await panel.webview.postMessage({ type: 'status', text: 'Choose a direct provider and model with the next request.' });
			}
			return;
		}
		if (this.running) { return; }
		this.running = true;
		const source = new vscode.CancellationTokenSource();
		const abort = new AbortController();
		const subscription = source.token.onCancellationRequested(() => abort.abort());
		this.cancellation = source;
		try {
			await this.respond(msg, panel, abort.signal, source.token);
		} finally {
			this.running = false;
			if (this.cancellation === source) { this.cancellation = undefined; }
			subscription.dispose();
			source.dispose();
			if (this.panel === panel) {
				await panel.webview.postMessage({ type: 'done' });
				await this.showPending();
			}
		}
	}

	private async respond(message: Extract<NativeAssistantMessage, { type: 'submit' }>, panel: vscode.WebviewPanel, signal: AbortSignal, token: vscode.CancellationToken): Promise<void> {
		try {
			// Revalidate policy on each request; settings can change while the
			// panel is open. Never silently choose a legacy or cloud model.
			if (!this.selection) {
				this.selection = await this.selectModel(signal);
			}
			if (this.panel !== panel) { return; }
			if (!this.selection || signal.aborted) {
				// No provider or model was chosen (dismissed, no key, or blocked by policy): the panel must not go on saying a request is under way.
				await panel.webview.postMessage({ type: 'status', text: signal.aborted ? 'Cancelled' : 'Nothing was sent. Choose a provider and model to send your request.' });
				return;
			}
			const usesProjectFacts = message.projectFacts && (message.mode === 'guide' || message.mode === 'fix');
			const context: DirectAssistantContext = {
				material: message.attached && this.attachment ? [this.attachment] : [],
				projectFacts: usesProjectFacts ? await this.projectFacts(token).catch(() => undefined) : undefined,
			};
			if (this.panel !== panel || signal.aborted) { return; }
			const policy = this.policy();
			const privacy = assessDirectPrivacy(message.mode, message.prompt, context);
			if (privacy.privacy === 'local-only' && !this.service.allowed(this.selection.providerId, { ...policy, localOnly: true })) {
				// The reasons name detectors and file paths, never the secret or the code.
				await panel.webview.postMessage({ type: 'status', text: vscode.l10n.t('Nothing was sent. This request has to stay on this computer: {0}. Use Change Model to choose a local model, or remove that content.', privacy.reasons.join('; ')) });
				return;
			}
			const providerLabel = directProviderLabel(this.selection.providerId);
			await panel.webview.postMessage({ type: 'selection', providerId: providerLabel, modelId: this.selection.modelId });
			await panel.webview.postMessage({ type: 'status', text: `Using ${providerLabel} / ${this.selection.modelId} (direct)` });
			let chars = 0;
			const result = await this.service.send({
				...this.selection,
				mode: message.mode,
				prompt: message.prompt,
				context,
				signal,
				policy,
				onEvent: async event => {
					if (this.panel !== panel || signal.aborted) { return; }
					if (event.type === 'text-delta') {
						chars += event.text.length;
						if (chars > 400_000) { this.cancellation?.cancel(); return; }
						await panel.webview.postMessage({ type: 'delta', text: event.text });
					}
				},
			});
			if (this.panel === panel) {
				const status = result.outcome === 'success' ? 'Complete' : result.outcome === 'cancelled' || signal.aborted ? 'Cancelled' : failureStatus(providerLabel, result.attempts.at(-1)?.reason);
				await panel.webview.postMessage({ type: 'status', text: status });
			}
		} catch {
			// No raw provider error, API key or source content reaches UI/logs.
			if (this.panel === panel) {
				await panel.webview.postMessage({ type: 'status', text: signal.aborted ? 'Cancelled' : 'Direct AI unavailable. Check your provider configuration and privacy settings.' });
			}
		}
	}

	dispose(): void {
		this.cancellation?.cancel();
		this.panel?.dispose();
		this.cancellation?.dispose();
	}
}

/** The Cognify AI panel, for the commands that open it with a request. */
export interface NativeAssistantHandle extends vscode.Disposable {
	open(request?: NativeAssistantRequest): void;
}

/** Independent editor-owned UI: Cognify's assistant, on direct providers, without Chat or a Copilot sign-in. */
export function registerNativeAssistant(context: vscode.ExtensionContext, projectFacts: ProjectFactsProvider): NativeAssistantHandle {
	const view = new NativeAssistant(context, projectFacts);
	const store = vscode.Disposable.from(view, vscode.commands.registerCommand('cognify.ai.openNativeAssistant', () => view.show()));
	return { open: request => view.show(request), dispose: () => store.dispose() };
}
