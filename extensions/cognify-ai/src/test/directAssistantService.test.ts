/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DirectAssistantService } from '../directAssistantService.ts';
import { DirectProviderRegistry } from '../providers/registry.ts';
import { ProviderFailure, type CognifyModelProvider, type ProviderRequest } from '../providers/contracts.ts';

function fakeProvider(id: 'openai' | 'ollama', captured: ProviderRequest[], calls: { discovery: number; inference: number }, residency: 'cloud' | 'local' = id === 'ollama' ? 'local' : 'cloud'): CognifyModelProvider {
	return {
		id, residency,
		async listModels() { calls.discovery++; return [{ id: 'mock', displayName: 'Mock', capabilities: {} }]; },
		async *stream(request) {
			calls.inference++;
			captured.push(request);
			yield { type: 'text-delta', text: 'hello' };
			yield { type: 'complete', finishReason: 'stop' };
		},
	};
}
describe('Sprint 8 native direct AI application service', () => {
	it('streams from the explicitly selected provider without Copilot', async () => {
		const registry = new DirectProviderRegistry();
		const calls = { discovery: 0, inference: 0 };
		const requests: ProviderRequest[] = [];
		registry.register(fakeProvider('openai', requests, calls));
		const service = new DirectAssistantService(registry);
		const signal = new AbortController().signal;
		assert.equal((await service.models('openai', { localOnly: false }, signal))[0].id, 'mock');
		const texts: string[] = [];
		const result = await service.send({ providerId: 'openai', modelId: 'mock', mode: 'chat', prompt: 'hello', policy: { localOnly: false }, signal, onEvent: event => { if (event.type === 'text-delta') { texts.push(event.text); } } });
		assert.equal(result.outcome, 'success');
		assert.equal(result.providerId, 'openai');
		assert.deepEqual(texts, ['hello']);
		assert.equal(calls.inference, 1);
		assert.equal(requests[0].tools, undefined);
		assert.deepEqual(requests[0].messages, [{ role: 'user', content: 'hello' }]);
	});
	it('blocks cloud model discovery and network streams under local-only', async () => {
		const calls = { discovery: 0, inference: 0 };
		const registry = new DirectProviderRegistry();
		registry.register(fakeProvider('openai', [], calls));
		registry.register(fakeProvider('ollama', [], calls));
		const service = new DirectAssistantService(registry);
		const signal = new AbortController().signal;
		await assert.rejects(service.models('openai', { localOnly: true }, signal));
		const result = await service.send({ providerId: 'openai', modelId: 'mock', mode: 'chat', prompt: 'hi', policy: { localOnly: true }, signal, onEvent: () => {} });
		assert.equal(result.outcome, 'failed');
		assert.equal(calls.discovery, 0);
		assert.equal(calls.inference, 0);
	});
	it('adds a read-only Plan instruction and never offers tools', async () => {
		const requests: ProviderRequest[] = [];
		const registry = new DirectProviderRegistry();
		registry.register(fakeProvider('ollama', requests, { discovery: 0, inference: 0 }));
		const result = await new DirectAssistantService(registry).send({ providerId: 'ollama', modelId: 'mock', mode: 'plan', prompt: 'Plan work', policy: { localOnly: true }, signal: new AbortController().signal, onEvent: () => {} });
		assert.equal(result.outcome, 'success');
		assert.match(requests[0].messages[0].content, /read-only/);
		assert.match(requests[0].messages[0].content, /Plan work/);
		assert.equal(requests[0].tools, undefined);
	});
	it('sends a role command as the role\'s instructions and the user\'s text, with nothing from the workspace', async () => {
		const requests: ProviderRequest[] = [];
		const registry = new DirectProviderRegistry();
		registry.register(fakeProvider('ollama', requests, { discovery: 0, inference: 0 }));
		const service = new DirectAssistantService(registry);
		for (const mode of ['explain', 'guide', 'fix', 'review'] as const) {
			await service.send({ providerId: 'ollama', modelId: 'mock', mode, prompt: 'TypeError: x is undefined', policy: { localOnly: true }, signal: new AbortController().signal, onEvent: () => { } });
		}
		assert.deepStrictEqual(requests.map(request => ({
			role: /You are the (\w+) role in Cognify IDE/.exec(request.messages[0].content)?.[1],
			messages: request.messages.length,
			carriesUserText: request.messages[0].content.includes('TypeError: x is undefined'),
			projectContext: request.messages[0].content.includes('What Cognify knows about this project'),
			tools: request.tools,
		})), [
			{ role: 'Tutor', messages: 1, carriesUserText: true, projectContext: false, tools: undefined },
			{ role: 'Tutor', messages: 1, carriesUserText: true, projectContext: false, tools: undefined },
			{ role: 'Coder', messages: 1, carriesUserText: true, projectContext: false, tools: undefined },
			{ role: 'Reviewer', messages: 1, carriesUserText: true, projectContext: false, tools: undefined },
		]);
	});
	it('sends attached code and project facts only when the request carries them', async () => {
		const requests: ProviderRequest[] = [];
		const registry = new DirectProviderRegistry();
		registry.register(fakeProvider('openai', requests, { discovery: 0, inference: 0 }));
		const service = new DirectAssistantService(registry);
		const context = { material: [{ label: 'app/main.py:5-35', text: 'print(x)', path: 'app/main.py' }], projectFacts: 'Run: `uvicorn app.main:app`.' };
		for (const mode of ['chat', 'plan', 'explain', 'guide', 'fix', 'review'] as const) {
			await service.send({ providerId: 'openai', modelId: 'mock', mode, prompt: 'NameError at line 20', context, policy: { localOnly: false }, signal: new AbortController().signal, onEvent: () => { } });
		}
		assert.deepStrictEqual(requests.map(request => {
			const content = request.messages[0].content;
			return [content.includes('NameError at line 20'), content.includes('### app/main.py:5-35') && content.includes('print(x)'), content.includes('uvicorn app.main:app')];
		}), [
			[true, true, false],
			[true, true, false],
			[true, true, false],
			[true, true, true],
			[true, true, true],
			[true, true, false],
		]);
	});
	it('keeps a request with a credential or a sensitive file on this computer', async () => {
		const calls = { discovery: 0, inference: 0 };
		const local = { discovery: 0, inference: 0 };
		const registry = new DirectProviderRegistry();
		registry.register(fakeProvider('openai', [], calls));
		registry.register(fakeProvider('ollama', [], local));
		const service = new DirectAssistantService(registry);
		// Built at run time, so the file holds no credential-shaped literal.
		const key = 'sk-' + 'a1B2'.repeat(10);
		const send = (providerId: string, prompt: string, material: { label: string; text: string; path?: string }[]) => service.send({ providerId, modelId: 'mock', mode: 'explain', prompt, context: { material }, policy: { localOnly: false }, signal: new AbortController().signal, onEvent: () => { } });
		const outcomes = [
			(await send('openai', `why does ${key} fail?`, [])).outcome,
			(await send('openai', 'explain', [{ label: 'config.py:1-3', text: `api_key = "${key}"`, path: 'config.py' }])).outcome,
			(await send('openai', 'explain', [{ label: '.env:1-2', text: 'DEBUG=1', path: '.env' }])).outcome,
			(await send('ollama', 'explain', [{ label: '.env:1-2', text: 'DEBUG=1', path: '.env' }])).outcome,
			(await send('openai', 'explain', [{ label: 'app.py:1-2', text: 'DEBUG = 1', path: 'app.py' }])).outcome,
		];
		assert.deepStrictEqual({ outcomes, cloudCalls: calls.inference, localCalls: local.inference }, { outcomes: ['failed', 'failed', 'failed', 'success', 'success'], cloudCalls: 1, localCalls: 1 });
	});
	it('rejects tool events rather than executing them', async () => {
		const registry = new DirectProviderRegistry();
		registry.register({ id: 'ollama', residency: 'local', async listModels() { return []; }, async *stream() { yield { type: 'tool-call', name: 'shell', callId: '1', argumentsJson: '{}' }; } });
		let forwarded = 0;
		const result = await new DirectAssistantService(registry).send({ providerId: 'ollama', modelId: 'mock', mode: 'plan', prompt: 'test', policy: { localOnly: true }, signal: new AbortController().signal, onEvent: () => { forwarded++; } });
		assert.equal(result.outcome, 'failed');
		assert.equal(forwarded, 0);
	});
	it('does not send or discover after cancellation and validates prompt size', async () => {
		const calls = { discovery: 0, inference: 0 };
		const registry = new DirectProviderRegistry();
		registry.register(fakeProvider('ollama', [], calls));
		const service = new DirectAssistantService(registry);
		const ctrl = new AbortController();
		ctrl.abort();
		assert.deepEqual(await service.models('ollama', { localOnly: true }, ctrl.signal), []);
		const result = await service.send({ providerId: 'ollama', modelId: 'mock', mode: 'chat', prompt: 'valid', policy: { localOnly: true }, signal: ctrl.signal, onEvent: () => {} });
		assert.equal(result.outcome, 'cancelled');
		assert.equal(calls.inference, 0);
		await assert.rejects(service.send({ providerId: 'ollama', modelId: 'mock', mode: 'chat', prompt: ' ', policy: { localOnly: true }, signal: new AbortController().signal, onEvent: () => {} }));
	});
	it('never implicitly retries across models or providers', async () => {
		const registry = new DirectProviderRegistry();
		let fallbackInvoked = false;
		registry.register({
			id: 'openai', residency: 'cloud', async listModels() { return []; },
			async *stream() { throw new ProviderFailure('openai', 'unavailable'); yield { type: 'text-delta', text: 'never' }; },
		});
		registry.register({
			id: 'ollama', residency: 'local', async listModels() { return []; },
			async *stream() { fallbackInvoked = true; yield { type: 'text-delta', text: 'not allowed' }; },
		});
		const r = await new DirectAssistantService(registry).send({ providerId: 'openai', modelId: 'mock', mode: 'chat', prompt: 'hello', policy: { localOnly: false }, signal: new AbortController().signal, onEvent: () => {} });
		assert.equal(r.outcome, 'failed');
		assert.equal(fallbackInvoked, false);
	});
});
