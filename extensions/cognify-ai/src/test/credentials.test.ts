/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SecretStorageCredentials } from '../providers/credentials.ts';

describe('Provider credentials', () => {
	it('saves only through injected secure storage and supports revocation', async () => {
		const records = new Map<string, string>();
		const secrets = new SecretStorageCredentials({
			async get(key) { return records.get(key); },
			async store(key, value) { records.set(key, value); },
			async delete(key) { records.delete(key); },
		});
		assert.equal(await secrets.configured('anthropic'), false);
		await secrets.store('anthropic', 'test-credential');
		assert.equal(await secrets.configured('anthropic'), true);
		assert.equal(records.get('cognify.ai.provider.credential.v1.anthropic'), 'test-credential');
		await secrets.delete('anthropic');
		assert.equal(await secrets.get('anthropic'), undefined);
	});
	it('rejects malformed credentials without echoing their value', async () => {
		const secrets = new SecretStorageCredentials({
			async get() { return undefined; }, async store() { throw new Error('should not store'); }, async delete() { },
		});
		await assert.rejects(secrets.store('openai', 'not-a-key\n'), /Invalid provider credential/);
		await assert.rejects(secrets.store('gemini', '  secret'), /Invalid provider credential/);
	});
});
