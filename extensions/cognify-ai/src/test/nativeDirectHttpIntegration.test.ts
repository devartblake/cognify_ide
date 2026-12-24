/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DirectAssistantService } from '../directAssistantService.ts';
import { DirectHttpProvider } from '../providers/httpProviders.ts';
import { DirectProviderRegistry } from '../providers/registry.ts';
import type { DirectProviderId, ProviderCredentialStore } from '../providers/contracts.ts';

const credentials: ProviderCredentialStore = {
	async get() { return 'fixture-secret-never-log'; },
	async store() { },
	async delete() { },
};
const fixtures: Record<DirectProviderId, { path: string; body: string; modelResponse: string; text: string }> = {
	openai: { path: '/v1/chat/completions', body: 'data: {"choices":[{"delta":{"content":"openai-ok"}}]}\n\ndata: {"choices":[{"finish_reason":"stop"}]}\n\n', modelResponse: '{"data":[{"id":"test-model"}]}', text: 'openai-ok' },
	anthropic: { path: '/v1/messages', body: 'event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"text":"anthropic-ok"}}\n\nevent: message_stop\ndata: {"type":"message_stop"}\n\n', modelResponse: '{"data":[{"id":"test-model"}]}', text: 'anthropic-ok' },
	gemini: { path: ':streamGenerateContent?alt=sse', body: 'data: {"candidates":[{"content":{"parts":[{"text":"gemini-ok"}]},"finishReason":"STOP"}]}\n\n', modelResponse: '{"models":[{"name":"models/test-model"}]}', text: 'gemini-ok' },
	ollama: { path: '/api/chat', body: '{"message":{"content":"ollama-ok"},"done":false}\n{"done":true}\n', modelResponse: '{"models":[{"name":"test-model"}]}', text: 'ollama-ok' },
};

describe('S8-F5 direct provider integration fixtures (no Copilot)', () => {
	for (const id of ['openai', 'anthropic', 'gemini', 'ollama'] as const) {
		it(`${id}: discovers model and streams in native assistant service`, async () => {
			const fixture = fixtures[id];
			const calls: string[] = [];
			const fetcher: typeof fetch = async (input, init) => {
				const url = String(input);
				calls.push(url);
				assert.equal(init?.redirect, 'error');
				const isGet = init?.method === 'GET';
				if (!isGet) { assert.ok(url.includes(fixture.path)); }
				return new Response(isGet ? fixture.modelResponse : fixture.body, { status: 200 });
			};
			const registry = new DirectProviderRegistry();
			registry.register(new DirectHttpProvider({ id, credentials, fetcher }));
			const service = new DirectAssistantService(registry);
			const signal = new AbortController().signal;
			const policy = { localOnly: id === 'ollama' };
			const models = await service.models(id, policy, signal);
			assert.equal(models[0].id, 'test-model');
			const output: string[] = [];
			const result = await service.send({
				providerId: id, modelId: 'test-model', mode: 'chat', prompt: 'hello', policy, signal,
				onEvent: event => { if (event.type === 'text-delta') { output.push(event.text); } },
			});
			assert.equal(result.outcome, 'success');
			assert.equal(output.join(''), fixture.text);
			assert.equal(calls.length, 2);
			assert.ok(calls.every(url => !url.includes('fixture-secret-never-log')));
		});
	}
	it('local-only blocks cloud inference before any network request', async () => {
		let requests = 0;
		const fetcher: typeof fetch = async () => { requests++; throw new Error('should not call network'); };
		const registry = new DirectProviderRegistry();
		registry.register(new DirectHttpProvider({ id: 'openai', credentials, fetcher }));
		const service = new DirectAssistantService(registry);
		const signal = new AbortController().signal;
		await assert.rejects(service.models('openai', { localOnly: true }, signal));
		const outcome = await service.send({
			providerId: 'openai', modelId: 'test-model', mode: 'plan', prompt: 'plan',
			policy: { localOnly: true }, signal, onEvent: () => { },
		});
		assert.equal(outcome.outcome, 'failed');
		assert.equal(requests, 0);
	});
});
