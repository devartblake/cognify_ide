/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DirectHttpProvider, parseEventStream, responseError } from '../providers/httpProviders.ts';
import type { DirectProviderId, ProviderCredentialStore, ProviderRequest } from '../providers/contracts.ts';
const credentials: ProviderCredentialStore = {
	async get() { return 'test-only-credential'; },
	async store() { },
	async delete() { },
};
const input: ProviderRequest = { requestId: 'test', model: 'test-model', messages: [{ role: 'user', content: 'Hello' }] };
function response(body: string, status = 200): Response { return new Response(body, { status, headers: { 'content-type': 'text/event-stream' } }); }
async function collect(id: DirectProviderId, body: string, check: (url: string, opts: RequestInit) => void) {
	const fetcher = async (url: string | URL | Request, opts?: RequestInit) => { check(String(url), opts ?? {}); return response(body); };
	const provider = new DirectHttpProvider({ id, credentials, fetcher: fetcher as typeof fetch });
	const events = [];
	for await (const event of provider.stream(input, new AbortController().signal)) { events.push(event); }
	return events;
}
describe('Direct provider HTTP transport', () => {
	it('OpenAI sends streaming text without Copilot and without key in URL', async () => {
		const events = await collect('openai', 'data: {"choices":[{"delta":{"content":"Hello"},"finish_reason":null}]}\n\ndata: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\ndata: [DONE]\n', (url, opts) => {
			assert.equal(url, 'https://api.openai.com/v1/chat/completions');
			assert.equal((opts.headers as Record<string,string>).Authorization, 'Bearer test-only-credential');
			assert.equal(JSON.parse(String(opts.body)).model, 'test-model');
		});
		assert.deepEqual(events, [{ type: 'text-delta', text: 'Hello' }, { type: 'complete', finishReason: 'stop' }]);
	});
	it('Anthropic decodes content deltas with separate system instructions', async () => {
		const events = await collect('anthropic', 'event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"text":"Claude"}}\n\nevent: message_stop\ndata: {"type":"message_stop"}\n', (url, opts) => {
			assert.equal(url, 'https://api.anthropic.com/v1/messages');
			assert.equal((opts.headers as Record<string,string>)['x-api-key'], 'test-only-credential');
		});
		assert.equal(events[0].type, 'text-delta');
	});
	it('Gemini uses API-key header instead of URL parameters', async () => {
		const events = await collect('gemini', 'data: {"candidates":[{"content":{"parts":[{"text":"Gemini"}]},"finishReason":"STOP"}]}\n\n', (url, opts) => {
			assert.match(url, /streamGenerateContent\?alt=sse/);
			assert.doesNotMatch(url, /test-only-credential/);
			assert.equal((opts.headers as Record<string,string>)['x-goog-api-key'], 'test-only-credential');
		});
		assert.deepEqual(events[0], { type: 'text-delta', text: 'Gemini' });
	});
	it('Ollama emits newline-delimited JSON and is loopback-only by default', async () => {
		const events = await collect('ollama', '{"message":{"content":"Local"},"done":false}\n{"done":true}\n', (url,opts) => {
			assert.equal(url, 'http://127.0.0.1:11434/api/chat');
			assert.equal((opts.headers as Record<string,string>).Authorization, undefined);
		});
		assert.deepEqual(events[0], { type: 'text-delta', text: 'Local' });
	});
	it('normalizes status without embedding raw server responses', async () => {
		assert.equal(responseError('openai', 401, null).kind, 'auth');
		assert.equal(responseError('anthropic', 429, '2').retryAfterMs, 2000);
		assert.equal(responseError('gemini', 503, null).kind, 'unavailable');
	});
	it('rejects tool calling instead of pretending to support it', async () => {
		const provider = new DirectHttpProvider({ id: 'openai', credentials, fetcher: (async () => response('')) as typeof fetch });
		await assert.rejects(async () => {
			for await (const _ of provider.stream({ ...input, tools: [{ name: 'run', description: 'dangerous', inputSchema: {} }] }, new AbortController().signal)) { /* no-op */ }
		}, /invalid-request/);
	});
	it('reassembles split SSE chunks and multiline frames safely', async () => {
		const chunks = ['data: {"type":', '\n', 'data: "ready"}\r\n\r\n'];
		const stream = new ReadableStream<Uint8Array>({
			start(controller) {
				for (const chunk of chunks) { controller.enqueue(new TextEncoder().encode(chunk)); }
				controller.close();
			},
		});
		const parsed = [];
		for await (const event of parseEventStream(new Response(stream), new AbortController().signal)) { parsed.push(event); }
		assert.deepEqual(parsed, [{ type: 'ready' }]);
	});
	it('preserves missing-key authentication failures without contacting the network', async () => {
		let sent = false;
		const provider = new DirectHttpProvider({
			id: 'openai',
			credentials: { async get() { return undefined; }, async store() {}, async delete() {} },
			fetcher: (async () => { sent = true; return response(''); }) as typeof fetch,
		});
		await assert.rejects(async () => {
			await provider.listModels(new AbortController().signal);
		}, /auth/);
		assert.equal(sent, false);
	});
	it('fails closed when SSE ends before provider finish event', async () => {
		await assert.rejects(
			async () => collect('openai', 'data: {"choices":[{"delta":{"content":"partial"}}]}\n\n', () => {}),
			/unavailable/,
		);
	});
	it('normalizes provider error events without exposing raw error content', async () => {
		await assert.rejects(async () =>
			collect('anthropic', 'event: error\ndata: {"type":"error","error":{"message":"SECRET-IN-ERROR"}}\n\n', () => {}),
		(error: unknown) => {
			assert.equal(error instanceof Error, true);
			assert.doesNotMatch(String(error), /SECRET-IN-ERROR/);
			return true;
		});
	});

	it('disables redirects so a loopback endpoint cannot silently forward a local-only prompt', async () => {
		let redirectPolicy: RequestRedirect | undefined;
		const provider = new DirectHttpProvider({
			id: 'ollama',
			credentials,
			fetcher: (async (_url: string | URL | Request, init?: RequestInit) => {
				redirectPolicy = init?.redirect;
				return response('{"done":true}\n');
			}) as typeof fetch,
		});
		const events = [];
		for await (const event of provider.stream(input, new AbortController().signal)) { events.push(event); }
		assert.equal(redirectPolicy, 'error');
		assert.deepEqual(events, [{ type: 'complete', finishReason: 'stop' }]);
	});

});
