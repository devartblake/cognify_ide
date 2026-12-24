/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import { ToolPermissionBroker } from './toolBroker.ts';
import type { AgentCheckpoint, AgentEvent, AgentPlan, IAgentRuntime } from './agentRuntimeContract.ts';

/**
 * Bounded reference implementation for Sprint 10. No model-controlled tool
 * execution: only pre-declared typed tool intents can reach the broker.
 * Checkpoints are process-local, and deliberately never auto-resume after crash.
 */
export class BoundedAgentRuntime implements IAgentRuntime {
	private readonly checkpoints = new Map<string, AgentCheckpoint>();
	private readonly broker: ToolPermissionBroker;
	private readonly trustedWorkspace: () => boolean;
	private readonly maxSteps: number;
	constructor(broker: ToolPermissionBroker, trustedWorkspace: () => boolean, maxSteps = 20) {
		this.broker = broker;
		this.trustedWorkspace = trustedWorkspace;
		this.maxSteps = maxSteps;
	}

	async recover(planId: string): Promise<AgentCheckpoint | undefined> {
		return this.checkpoints.get(planId);
	}

	async *run(plan: AgentPlan, signal: AbortSignal): AsyncIterable<AgentEvent> {
		if (!plan.id || plan.steps.length === 0 || plan.steps.length > this.maxSteps || new Set(plan.steps.map(s => s.id)).size !== plan.steps.length) {
			yield { type: 'stopped', reason: 'failed' };
			return;
		}
		if (this.checkpoints.has(plan.id)) {
			// Explicitly reject replay: a separate reviewed recovery API is required.
			yield { type: 'stopped', reason: 'failed' };
			return;
		}
		const completed: string[] = [];
		const checkpoint = (status: AgentCheckpoint['status']) => this.checkpoints.set(plan.id, { planId: plan.id, completedStepIds: [...completed], status });
		checkpoint('running');
		for (const step of plan.steps) {
			if (signal.aborted) {
				checkpoint('cancelled');
				yield { type: 'stopped', reason: 'cancelled' };
				return;
			}
			yield { type: 'step-started', stepId: step.id };
			if (step.tool) {
				yield { type: 'approval-required', stepId: step.id };
				const result = await this.broker.invoke(step.tool, { trustedWorkspace: this.trustedWorkspace(), signal });
				if (result.outcome !== 'success') {
					checkpoint(signal.aborted ? 'cancelled' : 'paused');
					yield { type: 'stopped', reason: signal.aborted ? 'cancelled' : 'failed' };
					return;
				}
			}
			completed.push(step.id);
			checkpoint('running');
			yield { type: 'step-completed', stepId: step.id };
		}
		checkpoint('complete');
		yield { type: 'stopped', reason: 'completed' };
	}
}
