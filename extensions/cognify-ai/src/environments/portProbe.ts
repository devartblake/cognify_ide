/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

// Waiting for a started app to answer (Sprint 5, S5-04). A port that accepts connections isn't
// enough: dev servers often open the port before they can serve a page, so the probe waits for
// an HTTP response (any status). No `vscode` import: unit-tested with `node --test`.

import { request } from 'node:http';
import { connect } from 'node:net';

export type PortState = 'ready' | 'timeout' | 'aborted';

/**
 * What tells a started app apart from its dev server (from the template): the body of `path`
 * contains `contains` only once the app is built. Flutter's dev server, for one, answers at once
 * and serves a page that stays blank until the first compile is done.
 */
export interface ReadyCheck {
	readonly path: string;
	readonly contains: string;
}

/** Whether `value` is a usable ready check. */
export function isReadyCheck(value: unknown): value is ReadyCheck {
	const check = value as Partial<ReadyCheck> | null;
	return !!check && typeof check === 'object' && typeof check.path === 'string' && check.path.startsWith('/') && typeof check.contains === 'string' && check.contains.length > 0;
}

export interface ProbeOptions {
	readonly host?: string;
	/**
	 * Waited for after the server answers. It is a hint: a server that answers but never passes
	 * the check counts as ready at the deadline, so a changed dev server only costs the wait.
	 */
	readonly ready?: ReadyCheck;
	readonly timeoutMs: number;
	readonly intervalMs?: number;
	readonly signal?: AbortSignal;
}

/** Whether something already listens on `port` (checked before Run starts the app). */
export function isPortInUse(port: number, host = '127.0.0.1', timeoutMs = 1_000): Promise<boolean> {
	return new Promise(resolve => {
		const socket = connect({ port, host });
		const done = (inUse: boolean) => {
			socket.destroy();
			resolve(inUse);
		};
		socket.setTimeout(timeoutMs, () => done(false));
		socket.once('connect', () => done(true));
		socket.once('error', () => done(false));
	});
}

/** One HTTP request to `/`; true if the server answered at all. */
function answersHttp(port: number, host: string, timeoutMs: number): Promise<boolean> {
	return new Promise(resolve => {
		const req = request({ host, port, path: '/', method: 'GET', timeout: timeoutMs }, response => {
			response.resume();
			resolve(true);
		});
		req.once('timeout', () => req.destroy());
		req.once('error', () => resolve(false));
		req.end();
	});
}

/** The most of a response body the ready check reads. */
const READY_BODY_LIMIT = 1024 * 1024;

/** One HTTP request to the check's path; true if the body contains its text. */
function passesReadyCheck(port: number, host: string, check: ReadyCheck, timeoutMs: number): Promise<boolean> {
	return new Promise(resolve => {
		const req = request({ host, port, path: check.path, method: 'GET', timeout: timeoutMs }, response => {
			let body = '';
			response.setEncoding('utf8');
			response.on('data', (chunk: string) => {
				body += chunk;
				if (body.length > READY_BODY_LIMIT) {
					req.destroy();
				}
			});
			response.once('end', () => resolve(body.includes(check.contains)));
			response.once('close', () => resolve(body.includes(check.contains)));
		});
		req.once('timeout', () => req.destroy());
		req.once('error', () => resolve(false));
		req.end();
	});
}

/** Polls until `port` serves HTTP (and passes `ready`, if given), the deadline passes, or `signal` aborts. */
export async function waitForHttp(port: number, options: ProbeOptions): Promise<PortState> {
	const host = options.host ?? '127.0.0.1';
	const interval = options.intervalMs ?? 500;
	const deadline = Date.now() + options.timeoutMs;
	let answered = false;
	while (Date.now() < deadline) {
		if (options.signal?.aborted) {
			return 'aborted';
		}
		if (await isPortInUse(port, host, Math.min(1_000, interval * 2)) && await answersHttp(port, host, 2_000)) {
			answered = true;
			if (!options.ready || await passesReadyCheck(port, host, options.ready, 2_000)) {
				return 'ready';
			}
		}
		await new Promise(resolve => setTimeout(resolve, interval));
	}
	if (options.signal?.aborted) {
		return 'aborted';
	}
	return answered ? 'ready' : 'timeout';
}
