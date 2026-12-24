/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DIRECT_PROVIDER_IDS, directProviderLabel, type CognifyModelProvider, type ProviderRequest, type ProviderStreamEvent } from '../providers/contracts.ts';
import { DirectProviderRegistry, isProviderAllowed, ollamaEndpointResidency } from '../providers/registry.ts';

function fakeProvider(id: string, residency: 'cloud' | 'local' | 'remote'): CognifyModelProvider {
	return {
		id,
		residency,
		async listModels() { return [{ id: 'fake', displayName: 'Fake', capabilities: { toolCalling: true } }]; },
		async *stream(_request: ProviderRequest, signal: AbortSignal): AsyncIterable<ProviderStreamEvent> {
			if (signal.aborted) { return; }
			yield { type: 'text-delta', text: 'hello' };
			yield { type: 'complete', finishReason: 'stop' };
		},
	};
}

describe('Sprint 8 direct provider contract', () => {
	it('registers exactly the four approved vendors', () => {
		const registry = new DirectProviderRegistry();
		for (const id of ['openai', 'anthropic', 'gemini', 'ollama']) {
			registry.register(fakeProvider(id, id === 'ollama' ? 'local' : 'cloud'));
		}
		assert.deepEqual(registry.available({ localOnly: false }).map(p => p.id), ['openai', 'anthropic', 'gemini', 'ollama']);
		assert.throws(() => registry.register(fakeProvider('copilot', 'cloud')), /Not a supported/);
		assert.throws(() => registry.register(fakeProvider('ollama', 'local')), /already registered/);
	});

	it('enforces local-only even for a pinned cloud provider', () => {
		const registry = new DirectProviderRegistry();
		registry.register(fakeProvider('openai', 'cloud'));
		registry.register(fakeProvider('ollama', 'local'));
		assert.deepEqual(registry.available({ localOnly: true }).map(p => p.id), ['ollama']);
		assert.throws(() => registry.requireAllowed('openai', { localOnly: true }), /blocked/);
		assert.equal(registry.requireAllowed('ollama', { localOnly: true }).id, 'ollama');
	});

	it('rejects remote inference without explicit permission', () => {
		const remote = fakeProvider('ollama', 'remote');
		assert.equal(isProviderAllowed(remote, { localOnly: true, allowRemoteInference: true }), false);
		assert.equal(isProviderAllowed(remote, { localOnly: false }), false);
		assert.equal(isProviderAllowed(remote, { localOnly: false, allowRemoteInference: true }), true);
		assert.equal(isProviderAllowed(fakeProvider('openai', 'cloud'), { localOnly: false, disabledProviderIds: new Set(['openai']) }), false);
	});

	it('only recognizes literal Ollama loopback endpoints as local', () => {
		for (const url of ['http://localhost:11434', 'http://127.0.0.1:11434', 'http://[::1]:11434']) {
			assert.equal(ollamaEndpointResidency(url), 'local', url);
		}
		for (const url of ['http://192.168.1.4:11434', 'https://ollama.example.com', 'http://0.0.0.0:11434', 'http://localhost.evil.com', 'file:///tmp/x', 'oops', 'http://user:pass@localhost:11434']) {
			assert.equal(ollamaEndpointResidency(url), 'remote', url);
		}
	});

	it('streams normalized events without VS Code language model dependencies', async () => {
		const provider = fakeProvider('anthropic', 'cloud');
		const events: ProviderStreamEvent[] = [];
		for await (const event of provider.stream({ requestId: 'test', model: 'fake', messages: [{ role: 'user', content: 'hello' }] }, new AbortController().signal)) {
			events.push(event);
		}
		assert.deepEqual(events, [{ type: 'text-delta', text: 'hello' }, { type: 'complete', finishReason: 'stop' }]);
	});
});

describe('Direct provider names', () => {
	it('names every provider the same way everywhere, and shows an unknown id as it is', () => {
		assert.deepStrictEqual([...DIRECT_PROVIDER_IDS, 'custom'].map(directProviderLabel), ['OpenAI', 'Anthropic', 'Google Gemini', 'Ollama (local)', 'custom']);
	});
});
