/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

/** No VS Code dependency: one trust and approval gate for every agent tool. */
export type ToolKind = 'read' | 'search' | 'patch' | 'terminal' | 'test' | 'git' | 'network';
export interface ToolIntent {
	readonly id: string;
	readonly kind: ToolKind;
	readonly workspaceRelativePath?: string;
	readonly summary: string;
}
export interface ToolExecutionContext {
	readonly trustedWorkspace: boolean;
	readonly signal: AbortSignal;
}
export type ToolApproval = 'allow-once' | 'deny';
export interface ToolApprovalPort {
	approve(intent: ToolIntent): Promise<ToolApproval>;
}
export interface ToolExecutor {
	run(intent: ToolIntent, signal: AbortSignal): Promise<unknown>;
}
export interface ToolResult {
	readonly allowed: boolean;
	readonly outcome: 'success' | 'denied' | 'cancelled' | 'failed';
	readonly result?: unknown;
}

/** Reject absolute, traversal and URI-like paths; executor MUST also verify resolved symlinks. */
export function validateWorkspaceRelativePath(path: string): boolean {
	if (!path || path.includes('\x00') || path.startsWith('/') || path.startsWith('\\') || /^[A-Za-z]:/.test(path) || /[\r\n]/.test(path)) { return false; }
	const parts = path.replace(/\\/g, '/').split('/');
	return !parts.some(x => x === '..' || x === '' || x === '.');
}

export class ToolPermissionBroker {
	private readonly approval: ToolApprovalPort;
	private readonly executor: ToolExecutor;
	constructor(approval: ToolApprovalPort, executor: ToolExecutor) {
		this.approval = approval;
		this.executor = executor;
	}

	async invoke(intent: ToolIntent, context: ToolExecutionContext): Promise<ToolResult> {
		if (context.signal.aborted) { return { allowed: false, outcome: 'cancelled' }; }
		if (!context.trustedWorkspace) { return { allowed: false, outcome: 'denied' }; }
		if (intent.workspaceRelativePath && !validateWorkspaceRelativePath(intent.workspaceRelativePath)) {
			return { allowed: false, outcome: 'denied' };
		}
		if (!intent.id || !intent.summary || !['read','search','patch','terminal','test','git','network'].includes(intent.kind)) {
			return { allowed: false, outcome: 'denied' };
		}
		// Fail closed for every operation until a human approves this exact intent.
		let decision: ToolApproval;
		try { decision = await this.approval.approve(intent); } catch { return { allowed: false, outcome: 'denied' }; }
		if (context.signal.aborted) { return { allowed: false, outcome: 'cancelled' }; }
		if (decision !== 'allow-once') { return { allowed: false, outcome: 'denied' }; }
		try {
			const result = await this.executor.run(intent, context.signal);
			return context.signal.aborted ? { allowed: true, outcome: 'cancelled' } : { allowed: true, outcome: 'success', result };
		} catch {
			// Never propagate raw command output or exception text into model/tool metadata.
			return { allowed: true, outcome: context.signal.aborted ? 'cancelled' : 'failed' };
		}
	}
}
