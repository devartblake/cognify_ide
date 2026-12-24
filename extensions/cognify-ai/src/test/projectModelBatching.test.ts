/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { canBeInput, ChangeBatcher } from '../projectModel/batching.ts';

describe('Project model change batching', () => {
	it('flushes after a quiet period, and after the longest wait when events never stop', () => {
		mock.timers.enable({ apis: ['setTimeout', 'Date'] });
		try {
			const flushedAt: number[] = [];
			const batcher = new ChangeBatcher(2_000, 10_000, () => flushedAt.push(Date.now()));
			// One event, then quiet: flushed 2 s later.
			batcher.touch();
			mock.timers.tick(2_000);
			// An event every second for 25 s: never quiet, so flushed every 10 s.
			for (let second = 0; second < 25; second++) {
				batcher.touch();
				mock.timers.tick(1_000);
			}
			// A cancelled batch is not flushed.
			batcher.touch();
			batcher.cancel();
			mock.timers.tick(60_000);
			assert.deepStrictEqual(flushedAt, [2_000, 12_000, 22_000]);
		} finally {
			mock.timers.reset();
		}
	});

	it('rules out paths under node_modules and .git', () => {
		assert.deepStrictEqual(
			['package.json', 'packages/api/package.json', '.github/workflows/ci.yml', 'node_modules/dep/package.json', 'packages/api/node_modules/dep/package.json', '.git/config', 'my_node_modules/package.json'].filter(canBeInput),
			['package.json', 'packages/api/package.json', '.github/workflows/ci.yml', 'my_node_modules/package.json'],
		);
	});
});
