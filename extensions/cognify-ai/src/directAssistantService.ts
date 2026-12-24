/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { randomUUID } from 'node:crypto';
import { DirectProviderRegistry, type ProviderAccessPolicy } from './providers/registry.ts';
import { routeDirectProviders, type DirectRouteOutcome } from './providers/directRouter.ts';
import type { ProviderModel, ProviderStreamEvent } from './providers/contracts.ts';
import { buildExplainPrompt, buildFixPrompt, buildGuidePrompt, buildReviewPrompt } from './rolePrompts.ts';

/**
 * What the assistant can be asked to do. All of them are read-only: Chat and Plan, and the
 * four role commands that `@cognify` offers in Chat (Explain, Guide Me, Fix, Review).
 */
export const DIRECT_ASSISTANT_MODES = ['chat', 'plan', 'explain', 'guide', 'fix', 'review'] as const;
export type DirectAssistantMode = typeof DIRECT_ASSISTANT_MODES[number];

/**
 * The text sent to the provider for a mode: Cognify's instructions for the mode or role, and
 * what the user typed. Nothing from the workspace is added.
 */
export function buildDirectPrompt(mode: DirectAssistantMode, prompt: string): string {
	switch (mode) {
		case 'plan': return 'Provide a read-only, numbered implementation plan. Never call tools, execute commands, or edit files.\n\n' + prompt;
		case 'explain': return buildExplainPrompt(prompt, []);
		case 'guide': return buildGuidePrompt(prompt, []);
		case 'fix': return buildFixPrompt(prompt, []);
		// The Reviewer's prompt expects code as attached material; here the code is what the user pasted.
		case 'review': return buildReviewPrompt('', [{ label: 'Pasted by the user', text: prompt }]);
		case 'chat': return prompt;
	}
}

export interface DirectAssistantSelection {
	readonly providerId: string;
	readonly modelId: string;
}

export interface DirectAssistantInput extends DirectAssistantSelection {
	readonly mode: DirectAssistantMode;
	readonly prompt: string;
	readonly policy: ProviderAccessPolicy;
	readonly signal: AbortSignal;
	readonly onEvent: (event: ProviderStreamEvent) => void | Promise<void>;
}

const MAX_PROMPT_LENGTH = 24_000;

/**
 * Cognify-owned direct inference boundary. No vscode.lm, no Copilot account,
 * no implicit source attachments, no tool execution and no cloud fallback.
 * The policy is checked before model discovery and again at stream time.
 */
export class DirectAssistantService {
	private readonly registry: DirectProviderRegistry;
	constructor(registry: DirectProviderRegistry) {
		this.registry = registry;
	}

	async models(providerId: string, policy: ProviderAccessPolicy, signal: AbortSignal): Promise<readonly ProviderModel[]> {
		if (signal.aborted) { return []; }
		const provider = this.registry.requireAllowed(providerId, policy);
		return provider.listModels(signal);
	}

	async send(input: DirectAssistantInput): Promise<DirectRouteOutcome> {
		if (!input.prompt.trim() || input.prompt.length > MAX_PROMPT_LENGTH) {
			throw new Error('Invalid Cognify prompt length');
		}
		if (input.signal.aborted) { return { outcome: 'cancelled', attempts: [] }; }
		// Do not include workspace code, selections, tools, or previous conversations
		// without explicit user-controlled context sharing.
		const prompt = buildDirectPrompt(input.mode, input.prompt);
		return routeDirectProviders(this.registry, {
			providerOrder: [input.providerId],
			maxAttempts: 1,
			request: {
				requestId: randomUUID(),
				model: input.modelId,
				messages: [{ role: 'user', content: prompt }],
			},
			policy: input.policy,
			signal: input.signal,
			onEvent: async event => {
				if (event.type === 'tool-call') {
					// Sprint 8 Chat and Plan are read-only. Tool calls must
					// never cross into a tool execution backend.
					throw new Error('Tool events not permitted in read-only mode');
				}
				await input.onEvent(event);
			},
		});
	}
}
