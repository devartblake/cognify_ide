/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import { createHash } from 'node:crypto';
import { validateWorkspaceRelativePath } from './toolBroker.ts';

export const MAX_EDIT_BYTES = 512 * 1024;
export interface EditProposal {
	readonly id: string;
	readonly workspaceRelativePath: string;
	readonly expectedSha256: string;
	readonly replacement: string;
}
export interface EditPreview {
	readonly proposalId: string;
	readonly workspaceRelativePath: string;
	readonly beforeSha256: string;
	readonly afterSha256: string;
	readonly beforeLines: number;
	readonly afterLines: number;
	readonly changed: boolean;
	/** Human-review-only text; never include this in audit events or model tool summaries. */
	readonly before: string;
	readonly after: string;
}
export type PreviewResult =
	| { readonly outcome: 'ready'; readonly preview: EditPreview }
	| { readonly outcome: 'denied' | 'stale' | 'too-large' | 'cancelled' };

export function sha256Text(value: string): string {
	return createHash('sha256').update(value, 'utf8').digest('hex');
}

/** Explicitly reject common secret/configuration targets, not just traversal. */
export function isReviewableEditPath(path: string): boolean {
	if (!validateWorkspaceRelativePath(path) || path.includes(':')) { return false; }
	const segments = path.replace(/\\/g, '/').toLowerCase().split('/');
	if (segments.some(segment => ['.git', '.ssh', '.aws', '.gnupg', 'node_modules'].includes(segment))) { return false; }
	const name = segments[segments.length - 1];
	return !(/^(?:\.env(?:\..*)?|id_rsa|id_ed25519|credentials(?:\..*)?|.*\.(?:pem|key|p12|pfx))$/.test(name));
}

/** No filesystem operations; call only with a trusted, explicitly read file snapshot.
 * The applying executor must recheck SHA and canonical paths/symlinks after approval.
 */
export function prepareSafeEditPreview(proposal: EditProposal, original: string, trusted: boolean, signal: AbortSignal): PreviewResult {
	if (signal.aborted) { return { outcome: 'cancelled' }; }
	if (!trusted || !proposal.id.trim() || !isReviewableEditPath(proposal.workspaceRelativePath) || !/^[a-f0-9]{64}$/.test(proposal.expectedSha256)) {
		return { outcome: 'denied' };
	}
	if (Buffer.byteLength(original, 'utf8') > MAX_EDIT_BYTES || Buffer.byteLength(proposal.replacement, 'utf8') > MAX_EDIT_BYTES) {
		return { outcome: 'too-large' };
	}
	const beforeSha256 = sha256Text(original);
	if (beforeSha256 !== proposal.expectedSha256) { return { outcome: 'stale' }; }
	if (signal.aborted) { return { outcome: 'cancelled' }; }
	const afterSha256 = sha256Text(proposal.replacement);
	return { outcome: 'ready', preview: {
		proposalId: proposal.id,
		workspaceRelativePath: proposal.workspaceRelativePath,
		beforeSha256, afterSha256,
		beforeLines: original.length === 0 ? 0 : original.split('\n').length,
		afterLines: proposal.replacement.length === 0 ? 0 : proposal.replacement.split('\n').length,
		changed: beforeSha256 !== afterSha256,
		before: original,
		after: proposal.replacement,
	} };
}
