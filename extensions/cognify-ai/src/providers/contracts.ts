/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

/**
 * Cognify-owned provider contract. No VS Code LM / Copilot dependency.
 * The first implementation slice defines the transport boundary only:
 * provider SDK/network adapters and credential storage arrive in CAI-02.
 */
export const DIRECT_PROVIDER_IDS = ['openai', 'anthropic', 'gemini', 'ollama'] as const;
export type DirectProviderId = typeof DIRECT_PROVIDER_IDS[number];
/** The providers' names as shown to the user. Product names, so not localized. */
export const DIRECT_PROVIDER_LABELS: Record<DirectProviderId, string> = {
	openai: 'OpenAI',
	anthropic: 'Anthropic',
	gemini: 'Google Gemini',
	ollama: 'Ollama (local)',
};

/** The name to show for a provider id; an id Cognify does not know is shown as it is. */
export function directProviderLabel(id: string): string {
	const known = DIRECT_PROVIDER_IDS.find(candidate => candidate === id);
	return known ? DIRECT_PROVIDER_LABELS[known] : id;
}
export type CognifyProviderId = DirectProviderId | (string & {});
export type ProviderResidency = 'cloud' | 'local' | 'remote';
export type ProviderRole = 'system' | 'user' | 'assistant' | 'tool';

export interface ProviderCapabilities {
	readonly toolCalling?: boolean;
	readonly vision?: boolean;
	readonly structuredOutput?: boolean;
	readonly maxInputTokens?: number;
	readonly maxOutputTokens?: number;
}

export interface ProviderModel {
	readonly id: string;
	readonly displayName: string;
	readonly capabilities: ProviderCapabilities;
}

export interface ProviderMessage {
	readonly role: ProviderRole;
	readonly content: string;
	readonly toolCallId?: string;
}

/** Tool definitions are data, not executable functions. Only the Cognify tool broker executes them. */
export interface ProviderToolDefinition {
	readonly name: string;
	readonly description: string;
	readonly inputSchema: Readonly<Record<string, unknown>>;
}

export interface ProviderRequest {
	readonly requestId: string;
	readonly model: string;
	readonly messages: readonly ProviderMessage[];
	readonly tools?: readonly ProviderToolDefinition[];
	readonly maxOutputTokens?: number;
}

export type ProviderStreamEvent =
	| { readonly type: 'text-delta'; readonly text: string }
	| { readonly type: 'tool-call'; readonly callId: string; readonly name: string; readonly argumentsJson: string }
	| { readonly type: 'usage'; readonly inputTokens?: number; readonly outputTokens?: number }
	| { readonly type: 'complete'; readonly finishReason: 'stop' | 'tool-calls' | 'length' | 'unknown' };

export type ProviderFailureKind =
	| 'auth' | 'rate-limited' | 'quota-exhausted' | 'unavailable'
	| 'invalid-request' | 'not-found' | 'policy-blocked'
	| 'context-too-large' | 'cancelled' | 'unknown';

/** Sanitized errors must never contain credentials, prompt text, or raw response bodies. */
export class ProviderFailure extends Error {
	readonly providerId: string;
	readonly kind: ProviderFailureKind;
	readonly retryAfterMs?: number;

	constructor(providerId: string, kind: ProviderFailureKind, retryAfterMs?: number) {
		super(`Provider ${providerId} failed: ${kind}`);
		this.name = 'ProviderFailure';
		this.providerId = providerId;
		this.kind = kind;
		this.retryAfterMs = retryAfterMs;
	}
}

/**
 * A provider reports where inference actually occurs. A non-loopback Ollama URL
 * is NOT classified as local, even if it uses the "ollama" provider id.
 */
export interface CognifyModelProvider {
	readonly id: CognifyProviderId;
	readonly residency: ProviderResidency;
	listModels(signal: AbortSignal): Promise<readonly ProviderModel[]>;
	stream(request: ProviderRequest, signal: AbortSignal): AsyncIterable<ProviderStreamEvent>;
}

/**
 * Credential lookup is injected, not stored in workspace configuration or
 * leaked into requests. Production implementation uses ExtensionContext.secrets.
 */
export interface ProviderCredentialStore {
	get(provider: DirectProviderId): Promise<string | undefined>;
	store(provider: DirectProviderId, value: string): Promise<void>;
	delete(provider: DirectProviderId): Promise<void>;
}
