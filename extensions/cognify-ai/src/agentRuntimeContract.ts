/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import type { ToolIntent } from './toolBroker.ts';
export interface AgentStep {
	readonly id: string;
	readonly description: string;
	readonly tool?: ToolIntent;
}
export interface AgentPlan {
	readonly id: string;
	readonly steps: readonly AgentStep[];
}
export type AgentEvent =
	| { readonly type: 'step-started'; readonly stepId: string }
	| { readonly type: 'step-completed'; readonly stepId: string }
	| { readonly type: 'approval-required'; readonly stepId: string }
	| { readonly type: 'stopped'; readonly reason: 'completed' | 'cancelled' | 'failed' };
export interface AgentCheckpoint {
	readonly planId: string;
	readonly completedStepIds: readonly string[];
	readonly status: 'running' | 'paused' | 'cancelled' | 'complete';
}
export interface IAgentRuntime {
	run(plan: AgentPlan, signal: AbortSignal): AsyncIterable<AgentEvent>;
	recover(planId: string): Promise<AgentCheckpoint | undefined>;
}
