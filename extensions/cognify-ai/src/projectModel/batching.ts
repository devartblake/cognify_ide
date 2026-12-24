/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

/** Folders whose files are never inputs of the project model. */
const NEVER_INDEXED = /(?:^|\/)(?:node_modules|\.git)\//;

/** Whether a workspace-relative path can be an input at all. A cheap check, made for every file event. */
export function canBeInput(path: string): boolean {
	return !NEVER_INDEXED.test(path);
}

/**
 * Batches a stream of events: `flush` runs once the stream has been quiet for `quietMs`,
 * and no later than `maxWaitMs` after the first event of the batch, so a stream that
 * never goes quiet (a long install, a build writing files) cannot hold a batch back for good.
 */
export class ChangeBatcher {
	private timer: ReturnType<typeof setTimeout> | undefined;
	/** When the oldest event of the current batch arrived. */
	private startedAt: number | undefined;

	private readonly quietMs: number;
	private readonly maxWaitMs: number;
	private readonly flush: () => void;

	// Plain fields, not parameter properties: the unit tests run this file with Node's type stripping.
	constructor(quietMs: number, maxWaitMs: number, flush: () => void) {
		this.quietMs = quietMs;
		this.maxWaitMs = maxWaitMs;
		this.flush = flush;
	}

	/** Records an event. */
	touch(): void {
		const now = Date.now();
		this.startedAt ??= now;
		clearTimeout(this.timer);
		const delay = Math.max(0, Math.min(this.quietMs, this.startedAt + this.maxWaitMs - now));
		this.timer = setTimeout(() => {
			this.timer = undefined;
			this.startedAt = undefined;
			this.flush();
		}, delay);
	}

	/** Forgets the current batch without flushing it. */
	cancel(): void {
		clearTimeout(this.timer);
		this.timer = undefined;
		this.startedAt = undefined;
	}
}
