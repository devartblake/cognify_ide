/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import type { DirectProviderId, ProviderCredentialStore } from './contracts.ts';

/** Minimal form of vscode.SecretStorage, kept injectable for tests. */
export interface SecretStoragePort {
	get(key: string): PromiseLike<string | undefined>;
	store(key: string, value: string): PromiseLike<void>;
	delete(key: string): PromiseLike<void>;
}

const PREFIX = 'cognify.ai.provider.credential.v1.';
const VALID = new Set<string>(['openai', 'anthropic', 'gemini', 'ollama']);

/** Raw provider keys are never returned to the UI or written to configuration. */
export class SecretStorageCredentials implements ProviderCredentialStore {
	private readonly storage: SecretStoragePort;

	constructor(storage: SecretStoragePort) {
		this.storage = storage;
	}

	private key(provider: DirectProviderId): string {
		if (!VALID.has(provider)) {
			throw new Error('Unsupported Cognify provider');
		}
		return PREFIX + provider;
	}

	async get(provider: DirectProviderId): Promise<string | undefined> {
		return await this.storage.get(this.key(provider));
	}

	async store(provider: DirectProviderId, value: string): Promise<void> {
		if (!value || value.trim() !== value || /[\r\n]/.test(value) || value.length > 8192) {
			throw new Error('Invalid provider credential');
		}
		await this.storage.store(this.key(provider), value);
	}

	async delete(provider: DirectProviderId): Promise<void> {
		await this.storage.delete(this.key(provider));
	}

	async configured(provider: DirectProviderId): Promise<boolean> {
		return !!(await this.get(provider));
	}
}
