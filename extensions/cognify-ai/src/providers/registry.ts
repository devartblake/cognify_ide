/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { DIRECT_PROVIDER_IDS, type CognifyModelProvider, type ProviderResidency } from './contracts.ts';

/** Transport policy is evaluated at selection AND immediately before stream. */
export interface ProviderAccessPolicy {
	readonly localOnly: boolean;
	readonly disabledProviderIds?: ReadonlySet<string>;
	readonly allowRemoteInference?: boolean;
}

/** Never infer the data residency of a provider solely from its brand name. */
export function isProviderAllowed(provider: CognifyModelProvider, policy: ProviderAccessPolicy): boolean {
	if (policy.disabledProviderIds?.has(provider.id)) {
		return false;
	}
	if (policy.localOnly) {
		return provider.residency === 'local';
	}
	if (provider.residency === 'remote' && !policy.allowRemoteInference) {
		return false;
	}
	return true;
}

/**
 * Direct providers are the default set. Copilot/vscode.lm adapters can only
 * join via a future explicit legacy compatibility registration path.
 */
export class DirectProviderRegistry {
	private readonly providers = new Map<string, CognifyModelProvider>();

	register(provider: CognifyModelProvider): void {
		if (!(DIRECT_PROVIDER_IDS as readonly string[]).includes(provider.id)) {
			throw new Error('Not a supported direct Cognify provider');
		}
		if (this.providers.has(provider.id)) {
			throw new Error('Direct provider already registered');
		}
		this.providers.set(provider.id, provider);
	}

	available(policy: ProviderAccessPolicy): readonly CognifyModelProvider[] {
		return [...this.providers.values()].filter(provider => isProviderAllowed(provider, policy));
	}

	requireAllowed(id: string, policy: ProviderAccessPolicy): CognifyModelProvider {
		const provider = this.providers.get(id);
		if (!provider || !isProviderAllowed(provider, policy)) {
			throw new Error('Provider unavailable or blocked by Cognify privacy policy');
		}
		return provider;
	}
}

/** Loopback-only is a prerequisite for local Ollama classification. */
export function ollamaEndpointResidency(rawUrl: string): ProviderResidency {
	let url: URL;
	try {
		url = new URL(rawUrl);
	} catch {
		return 'remote';
	}
	if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
		return 'remote';
	}
	const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
	if (hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '::1') {
		return 'local';
	}
	return 'remote';
}
