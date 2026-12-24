/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { ProviderFailure, type CognifyModelProvider, type DirectProviderId, type ProviderCredentialStore, type ProviderModel, type ProviderRequest, type ProviderStreamEvent } from './contracts.ts';
import { ollamaEndpointResidency } from './registry.ts';

type FetchPort = typeof fetch;
type Json = Record<string, unknown>;
const DEFAULT_OLLAMA = 'http://127.0.0.1:11434';
const CLOUD_BASES: Readonly<Record<'openai' | 'anthropic' | 'gemini', string>> = {
	openai: 'https://api.openai.com',
	anthropic: 'https://api.anthropic.com',
	gemini: 'https://generativelanguage.googleapis.com',
};

function record(value: unknown): Json {
	return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Json : {};
}
function list(value: unknown): unknown[] { return Array.isArray(value) ? value : []; }
function str(value: unknown): string { return typeof value === 'string' ? value : ''; }

export function responseError(id: DirectProviderId, status: number, retry: string | null): ProviderFailure {
	const kind = status === 401 || status === 403 ? 'auth' : status === 429 ? 'rate-limited' :
		status === 404 ? 'not-found' : status === 400 || status === 422 ? 'invalid-request' : status >= 500 ? 'unavailable' : 'unknown';
	const seconds = retry ? Number(retry) : Number.NaN;
	return new ProviderFailure(id, kind, Number.isFinite(seconds) && seconds >= 0 && seconds <= 3600 ? seconds * 1000 : undefined);
}

/** Parse SSE frames, including data split across chunks and multiline data fields. */
export async function* parseEventStream(response: Response, signal: AbortSignal): AsyncIterable<Json> {
	if (!response.body) { throw new Error('Streaming response unavailable'); }
	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	let buffer = '';
	let dataLines: string[] = [];
	let eventBytes = 0;
	const limit = 1024 * 1024;
	try {
		while (!signal.aborted) {
			const { done, value } = await reader.read();
			buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
			if (buffer.length > limit) { throw new Error('Streaming event exceeds size limit'); }
			// An SSE frame ends with a blank line. Several data fields belong
			// to the same JSON event; emitting each line separately is unsafe.
			let newline: number;
			while ((newline = buffer.indexOf('\n')) !== -1) {
				const line = buffer.slice(0, newline).replace(/\r$/, '');
				buffer = buffer.slice(newline + 1);
				if (line === '') {
					if (dataLines.length) {
						const payload = dataLines.join('\n');
						dataLines = [];
						eventBytes = 0;
						if (payload !== '[DONE]') { yield record(JSON.parse(payload)); }
					}
					continue;
				}
				if (line.startsWith('data:')) {
					const data = line.slice(5).replace(/^ /, '');
					eventBytes += data.length;
					if (eventBytes > limit) { throw new Error('Streaming event exceeds size limit'); }
					dataLines.push(data);
				}
			}
			if (done) {
				// Some providers terminate without the last blank line.
				if (buffer.startsWith('data:')) {
					const data = buffer.slice(5).replace(/^ /, '').replace(/\r$/, '');
					eventBytes += data.length;
					if (eventBytes > limit) { throw new Error('Streaming event exceeds size limit'); }
					dataLines.push(data);
				}
				if (dataLines.length) {
					const payload = dataLines.join('\n');
					if (payload !== '[DONE]') { yield record(JSON.parse(payload)); }
				}
				break;
			}
		}
	} finally {
		await reader.cancel().catch(() => undefined);
		reader.releaseLock();
	}
}

export async function* parseJsonLines(response: Response, signal: AbortSignal): AsyncIterable<Json> {
	if (!response.body) { throw new Error('Streaming response unavailable'); }
	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	let buffer = '';
	try {
		while (!signal.aborted) {
			const { done, value } = await reader.read();
			buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
			let newline: number;
			while ((newline = buffer.indexOf('\n')) !== -1) {
				const line = buffer.slice(0, newline).trim();
				buffer = buffer.slice(newline + 1);
				if (line) { yield record(JSON.parse(line)); }
			}
			if (buffer.length > 1024 * 1024) { throw new Error('Streaming event exceeds size limit'); }
			if (done) { break; }
		}
		if (buffer.trim()) { yield record(JSON.parse(buffer.trim())); }
	} finally {
		await reader.cancel().catch(() => undefined);
		reader.releaseLock();
	}
}

export interface DirectHttpProviderOptions {
	readonly id: DirectProviderId;
	readonly credentials: ProviderCredentialStore;
	readonly fetcher?: FetchPort;
	readonly ollamaUrl?: string;
}

/**
 * Native fetch transport: no Copilot or vscode.lm. This is a text-streaming
 * baseline. Tool use/vision are NOT advertised until protocol parity is tested.
 */
export class DirectHttpProvider implements CognifyModelProvider {
	readonly id: DirectProviderId;
	readonly residency: 'cloud' | 'local' | 'remote';
	private readonly base: string;
	private readonly fetcher: FetchPort;
	private readonly credentials: ProviderCredentialStore;
	constructor(options: DirectHttpProviderOptions) {
		this.id = options.id;
		this.credentials = options.credentials;
		this.fetcher = options.fetcher ?? fetch;
		this.base = options.id === 'ollama' ? (options.ollamaUrl ?? DEFAULT_OLLAMA).replace(/\/$/, '') : CLOUD_BASES[options.id];
		this.residency = options.id === 'ollama' ? ollamaEndpointResidency(this.base) : 'cloud';
		if (options.id === 'ollama' && !/^https?:\/\//.test(this.base)) { throw new Error('Invalid Ollama endpoint'); }
	}
	private async headers(): Promise<Record<string, string>> {
		const headers: Record<string, string> = { 'Content-Type': 'application/json' };
		if (this.id === 'ollama') { return headers; }
		const key = await this.credentials.get(this.id);
		if (!key) { throw new ProviderFailure(this.id, 'auth'); }
		switch (this.id) {
			case 'anthropic': return { ...headers, 'x-api-key': key, 'anthropic-version': '2023-06-01' };
			case 'gemini': return { ...headers, 'x-goog-api-key': key };
			default: return { ...headers, Authorization: `Bearer ${key}` };
		}
	}
	private async request(path: string, init: RequestInit, signal: AbortSignal): Promise<Response> {
		if (signal.aborted) { throw new ProviderFailure(this.id, 'cancelled'); }
		// Authentication errors must remain 'auth', not become 'unavailable'.
		const headers = await this.headers();
		if (signal.aborted) { throw new ProviderFailure(this.id, 'cancelled'); }
		let response: Response;
		try {
			response = await this.fetcher(this.base + path, { ...init, signal, redirect: 'error', headers: { ...headers, ...init.headers } });
		} catch {
			throw new ProviderFailure(this.id, signal.aborted ? 'cancelled' : 'unavailable');
		}
		if (!response.ok) { throw responseError(this.id, response.status, response.headers.get('retry-after')); }
		return response;
	}
	async listModels(signal: AbortSignal): Promise<readonly ProviderModel[]> {
		const path = this.id === 'ollama' ? '/api/tags' : this.id === 'anthropic' ? '/v1/models' : this.id === 'gemini' ? '/v1beta/models' : '/v1/models';
		const response = await this.request(path, { method: 'GET' }, signal);
		const json = record(await response.json());
		const items = this.id === 'ollama' ? list(json.models) : this.id === 'gemini' ? list(json.models) : list(json.data);
		return items.map(entry => {
			const item = record(entry);
			const rawId = this.id === 'ollama' ? str(item.name) : this.id === 'gemini' ? str(item.name).replace(/^models\//, '') : str(item.id);
			return { id: rawId, displayName: str(item.displayName) || rawId, capabilities: {} };
		}).filter(item => !!item.id);
	}
	async *stream(request: ProviderRequest, signal: AbortSignal): AsyncIterable<ProviderStreamEvent> {
		if (request.tools?.length) { throw new ProviderFailure(this.id, 'invalid-request'); }
		const max = request.maxOutputTokens ?? 1024;
		let path: string;
		let body: Json;
		switch (this.id) {
			case 'openai':
				path = '/v1/chat/completions';
				body = { model: request.model, stream: true, messages: request.messages.map(m => ({ role: m.role, content: m.content })), max_completion_tokens: max };
				break;
			case 'anthropic': {
				path = '/v1/messages';
				const system = request.messages.filter(m => m.role === 'system').map(m => m.content).join('\n');
				body = { model: request.model, max_tokens: max, stream: true,
					messages: request.messages.filter(m => m.role !== 'system').map(m => ({ role: m.role, content: m.content })),
					...(system ? { system } : {}) };
				break;
			}
			case 'gemini': {
				path = `/v1beta/models/${encodeURIComponent(request.model)}:streamGenerateContent?alt=sse`;
				body = { contents: request.messages.filter(m => m.role !== 'system').map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
					...(request.messages.some(m => m.role === 'system') ? { systemInstruction: { parts: request.messages.filter(m => m.role === 'system').map(m => ({ text: m.content })) } } : {}),
					generationConfig: { maxOutputTokens: max } };
				break;
			}
			default:
				path = '/api/chat';
				body = { model: request.model, stream: true, messages: request.messages.map(m => ({ role: m.role, content: m.content })) };
		}
		const response = await this.request(path, { method: 'POST', body: JSON.stringify(body) }, signal);
		const events = this.id === 'ollama' ? parseJsonLines(response, signal) : parseEventStream(response, signal);
		let finished = false;
		for await (const event of events) {
			if (signal.aborted) { throw new ProviderFailure(this.id, 'cancelled'); }
			if (event.type === 'error') { throw new ProviderFailure(this.id, 'unavailable'); }
			if (this.id === 'openai') {
				const choice = record(list(event.choices)[0]);
				const delta = record(choice.delta);
				if (str(delta.content)) { yield { type: 'text-delta', text: str(delta.content) }; }
				if (choice.finish_reason) { finished = true; yield { type: 'complete', finishReason: choice.finish_reason === 'length' ? 'length' : 'stop' }; }
			} else if (this.id === 'anthropic') {
				if (event.type === 'content_block_delta') {
					const delta = record(event.delta);
					if (str(delta.text)) { yield { type: 'text-delta', text: str(delta.text) }; }
				}
				if (event.type === 'message_stop') { finished = true; yield { type: 'complete', finishReason: 'stop' }; }
			} else if (this.id === 'gemini') {
				const choice = record(list(event.candidates)[0]);
				const content = record(choice.content);
				for (const part of list(content.parts)) { const t = str(record(part).text); if (t) { yield { type: 'text-delta', text: t }; } }
				if (str(choice.finishReason)) { finished = true; yield { type: 'complete', finishReason: str(choice.finishReason) === 'MAX_TOKENS' ? 'length' : 'stop' }; }
			} else {
				const t = str(record(event.message).content);
				if (t) { yield { type: 'text-delta', text: t }; }
				if (event.done === true) { finished = true; yield { type: 'complete', finishReason: 'stop' }; }
			}
		}
		if (signal.aborted) { throw new ProviderFailure(this.id, 'cancelled'); }
		if (!finished) { throw new ProviderFailure(this.id, 'unavailable'); }
	}
}
