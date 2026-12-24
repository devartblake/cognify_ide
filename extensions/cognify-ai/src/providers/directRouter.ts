/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { ProviderFailure, type CognifyModelProvider, type ProviderRequest, type ProviderStreamEvent } from './contracts.ts';
import { DirectProviderRegistry, type ProviderAccessPolicy } from './registry.ts';

/**
 * Sprint 8 pure transport router. Policy is checked immediately before each
 * attempt, not only when a candidate is discovered. No dependency on Copilot.
 */
export interface DirectRouteRequest {
	readonly providerOrder: readonly string[];
	readonly request: ProviderRequest;
	readonly policy: ProviderAccessPolicy;
	readonly signal: AbortSignal;
	readonly onEvent: (event: ProviderStreamEvent, servedBy: string) => void | Promise<void>;
	readonly maxAttempts?: number;
}
export interface DirectRouteOutcome {
	readonly providerId?: string;
	readonly attempts: readonly { readonly provider: string; readonly outcome: 'success' | 'failed'; readonly reason?: string }[];
	readonly outcome: 'success' | 'failed' | 'cancelled';
}
const FALLBACK = new Set(['auth', 'rate-limited', 'quota-exhausted', 'unavailable', 'not-found', 'context-too-large']);

/**
 * Never re-route after output is exposed; avoid joining pieces of responses
 * from two providers or accidentally duplicating side effects.
 */
export async function routeDirectProviders(registry: DirectProviderRegistry, input: DirectRouteRequest): Promise<DirectRouteOutcome> {
	const attempts: { provider: string; outcome: 'success' | 'failed'; reason?: string }[] = [];
	if (input.signal.aborted) { return { outcome: 'cancelled', attempts }; }
	const limit = Math.max(0, Math.min(input.maxAttempts ?? 3, 3));
	for (const id of input.providerOrder.slice(0, limit)) {
		if (input.signal.aborted) { return { outcome: 'cancelled', attempts }; }
		let provider: CognifyModelProvider;
		try {
			provider = registry.requireAllowed(id, input.policy);
		} catch {
			attempts.push({ provider: id, outcome: 'failed', reason: 'policy-blocked-or-unavailable' });
			continue;
		}
		let outputStarted = false;
		try {
			for await (const event of provider.stream(input.request, input.signal)) {
				if (input.signal.aborted) { return { outcome: 'cancelled', attempts }; }
				// Only text/tool-call content counts as an externally visible response.
				if (event.type === 'text-delta' || event.type === 'tool-call') { outputStarted = true; }
				await input.onEvent(event, provider.id);
			}
			if (input.signal.aborted) { return { outcome: 'cancelled', attempts }; }
			attempts.push({ provider: id, outcome: 'success' });
			return { providerId: id, outcome: 'success', attempts };
		} catch (e) {
			if (input.signal.aborted) { return { outcome: 'cancelled', attempts }; }
			const reason = e instanceof ProviderFailure ? e.kind : 'unknown';
			attempts.push({ provider: id, outcome: 'failed', reason });
			if (outputStarted || !(e instanceof ProviderFailure) || !FALLBACK.has(e.kind)) {
				break;
			}
		}
	}
	return { outcome: 'failed', attempts };
}
