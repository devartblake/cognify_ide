/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { randomUUID } from 'node:crypto';
import { DirectProviderRegistry, type ProviderAccessPolicy } from './providers/registry.ts';
import { routeDirectProviders, type DirectRouteOutcome } from './providers/directRouter.ts';
import type { ProviderModel, ProviderStreamEvent } from './providers/contracts.ts';
import { buildExplainPrompt, buildFixPrompt, buildGuidePrompt, buildReviewPrompt, materialSections, type ContextMaterial } from './rolePrompts.ts';
import { assessPrivacy, type PrivacyAssessment } from './privacy.ts';

/**
 * What the assistant can be asked to do. All of them are read-only: Chat and Plan, and
 * Cognify's four role commands (Explain, Guide Me, Fix, Review).
 */
export const DIRECT_ASSISTANT_MODES = ['chat', 'plan', 'explain', 'guide', 'fix', 'review'] as const;
export type DirectAssistantMode = typeof DIRECT_ASSISTANT_MODES[number];

/** What a request carries from the workspace. Only what the user chose to share; empty by default. */
export interface DirectAssistantContext {
	/** Code the user attached: a selection, or the lines around a problem. */
	readonly material?: readonly ContextMaterial[];
	/** How the project is run and tested, for Guide Me and Fix. */
	readonly projectFacts?: string;
}

/**
 * The text sent to the provider for a mode: Cognify's instructions for the mode or role, what
 * the user typed, and the context the user chose to share. Nothing else from the workspace is added.
 */
export function buildDirectPrompt(mode: DirectAssistantMode, prompt: string, context: DirectAssistantContext = {}): string {
	const material = context.material ?? [];
	switch (mode) {
		case 'plan': return ['Provide a read-only, numbered implementation plan. Never call tools, execute commands, or edit files.', prompt, materialSections(material)].filter(Boolean).join('\n\n');
		case 'explain': return buildExplainPrompt(prompt, material);
		case 'guide': return buildGuidePrompt(prompt, material, context.projectFacts);
		case 'fix': return buildFixPrompt(prompt, material, context.projectFacts);
		// The Reviewer's prompt expects code as attached material; with none attached, the code is what the user pasted.
		case 'review': return material.length > 0 ? buildReviewPrompt(prompt, material) : buildReviewPrompt('', [{ label: 'Pasted by the user', text: prompt }]);
		case 'chat': return [prompt, materialSections(material)].filter(Boolean).join('\n\n');
	}
}

/**
 * The privacy gate for a request (routing contract section 8), over everything that would be
 * sent: a credential in the text, or an attached sensitive file, keeps the request on this computer.
 */
export function assessDirectPrivacy(mode: DirectAssistantMode, prompt: string, context: DirectAssistantContext = {}): PrivacyAssessment {
	return assessPrivacy({
		texts: [buildDirectPrompt(mode, prompt, context)],
		paths: (context.material ?? []).flatMap(material => material.path ? [material.path] : []),
	});
}

export interface DirectAssistantSelection {
	readonly providerId: string;
	readonly modelId: string;
}

export interface DirectAssistantInput extends DirectAssistantSelection {
	readonly mode: DirectAssistantMode;
	readonly prompt: string;
	readonly context?: DirectAssistantContext;
	readonly policy: ProviderAccessPolicy;
	readonly signal: AbortSignal;
	readonly onEvent: (event: ProviderStreamEvent) => void | Promise<void>;
}

const MAX_PROMPT_LENGTH = 24_000;
/** The whole request: the prompt, the attached code and the project facts. */
const MAX_REQUEST_LENGTH = 120_000;

/**
 * Cognify-owned direct inference boundary. No vscode.lm, no Copilot account,
 * no implicit source attachments, no tool execution and no cloud fallback.
 * The policy is checked before model discovery and again at stream time, and
 * the privacy gate can only make it stricter.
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

	/** Whether a provider may be used under a policy. */
	allowed(providerId: string, policy: ProviderAccessPolicy): boolean {
		try {
			this.registry.requireAllowed(providerId, policy);
			return true;
		} catch {
			return false;
		}
	}

	async send(input: DirectAssistantInput): Promise<DirectRouteOutcome> {
		if (!input.prompt.trim() || input.prompt.length > MAX_PROMPT_LENGTH) {
			throw new Error('Invalid Cognify prompt length');
		}
		if (input.signal.aborted) { return { outcome: 'cancelled', attempts: [] }; }
		// Workspace code and project facts are included only when the caller passes them,
		// which the panel does only for what the user sees attached. No tools, no earlier conversations.
		const prompt = buildDirectPrompt(input.mode, input.prompt, input.context);
		if (prompt.length > MAX_REQUEST_LENGTH) {
			throw new Error('Invalid Cognify request length');
		}
		const localOnly = input.policy.localOnly || assessDirectPrivacy(input.mode, input.prompt, input.context).privacy === 'local-only';
		return routeDirectProviders(this.registry, {
			providerOrder: [input.providerId],
			maxAttempts: 1,
			request: {
				requestId: randomUUID(),
				model: input.modelId,
				messages: [{ role: 'user', content: prompt }],
			},
			policy: { ...input.policy, localOnly },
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
