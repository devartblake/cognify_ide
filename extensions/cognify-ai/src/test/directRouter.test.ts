/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ProviderFailure, type CognifyModelProvider, type ProviderRequest, type ProviderStreamEvent } from '../providers/contracts.ts';
import { DirectProviderRegistry } from '../providers/registry.ts';
import { routeDirectProviders } from '../providers/directRouter.ts';

const request: ProviderRequest = { requestId: 't', model: 'fake', messages: [{ role: 'user', content: 'hi' }] };
function provider(id: string, events: ProviderStreamEvent[], error?: Error): CognifyModelProvider {
	return { id, residency: id === 'ollama' ? 'local' : 'cloud',
		async listModels() { return []; },
		async *stream() { for (const event of events) { yield event; } if (error) { throw error; } },
	};
}
describe('Direct router policy and fallback', () => {
	it('fails closed on local-only despite cloud-first preference', async () => {
		const registry = new DirectProviderRegistry();
		registry.register(provider('openai', [{ type: 'text-delta', text: 'cloud' }]));
		registry.register(provider('ollama', [{ type: 'text-delta', text: 'local' }]));
		const texts: string[] = [];
		const result = await routeDirectProviders(registry, { providerOrder: ['openai', 'ollama'], request, policy: { localOnly: true }, signal: new AbortController().signal, onEvent: e => { if (e.type === 'text-delta') { texts.push(e.text); } } });
		assert.deepEqual(texts, ['local']);
		assert.equal(result.providerId, 'ollama');
		assert.equal(result.attempts[0].reason, 'policy-blocked-or-unavailable');
	});
	it('falls back before output for known recoverable provider failures', async () => {
		const registry = new DirectProviderRegistry();
		registry.register(provider('openai', [], new ProviderFailure('openai', 'rate-limited')));
		registry.register(provider('gemini', [{ type: 'text-delta', text: 'ok' }]));
		const result = await routeDirectProviders(registry, { providerOrder: ['openai', 'gemini'], request, policy: { localOnly: false }, signal: new AbortController().signal, onEvent: () => {} });
		assert.equal(result.providerId, 'gemini');
		assert.deepEqual(result.attempts.map(a => a.outcome), ['failed', 'success']);
	});
	it('never falls back after first visible text', async () => {
		const registry = new DirectProviderRegistry();
		registry.register(provider('openai', [{ type: 'text-delta', text: 'partial' }], new ProviderFailure('openai', 'rate-limited')));
		registry.register(provider('gemini', [{ type: 'text-delta', text: 'other' }]));
		const result = await routeDirectProviders(registry, { providerOrder: ['openai', 'gemini'], request, policy: { localOnly: false }, signal: new AbortController().signal, onEvent: () => {} });
		assert.equal(result.outcome, 'failed');
		assert.deepEqual(result.attempts.map(a => a.provider), ['openai']);
	});
	it('does not retry policy blocks or cancelled attempts', async () => {
		const registry = new DirectProviderRegistry();
		registry.register(provider('anthropic', [], new ProviderFailure('anthropic', 'policy-blocked')));
		registry.register(provider('gemini', [{ type: 'text-delta', text: 'bad' }]));
		const controller = new AbortController();
		const call = { providerOrder: ['anthropic', 'gemini'], request, policy: { localOnly: false }, signal: controller.signal, onEvent: () => {} };
		const result = await routeDirectProviders(registry, call);
		assert.deepEqual(result.attempts.map(a => a.provider), ['anthropic']);
		controller.abort();
		assert.equal((await routeDirectProviders(registry, call)).outcome, 'cancelled');
	});
	it('reports cancellation even if the provider stream finishes silently after abort', async () => {
		const controller = new AbortController();
		const registry = new DirectProviderRegistry();
		registry.register({
			id: 'ollama', residency: 'local',
			async listModels() { return []; },
			async *stream() { controller.abort(); return; yield { type: 'text-delta', text: 'never' }; },
		});
		const result = await routeDirectProviders(registry, {
			providerOrder: ['ollama'], request,
			policy: { localOnly: true }, signal: controller.signal, onEvent: () => {},
		});
		assert.equal(result.outcome, 'cancelled');
	});

});
