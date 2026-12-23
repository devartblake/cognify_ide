/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSensitiveSearchPath, searchCodeEvidence } from '../codeEvidence.ts';

test('excludes private files and returns precise line citations', async () => {
	const files: Record<string, string> = {
		'src/a.ts': 'const a = 1;\nfunction calculate() {}\n',
		'src/b.ts': 'calculate();',
		'.env': 'calculate=secret',
		'node_modules/x.ts': 'calculate();',
	};
	const read: string[] = [];
	const hits = await searchCodeEvidence({
		async findFiles() { return Object.keys(files); },
		async readFile(path) { read.push(path); return files[path]; },
	}, 'calculate', new AbortController().signal);
	assert.deepEqual(hits.map(h => [h.path, h.line]), [['src/a.ts', 2], ['src/b.ts', 1]]);
	assert.deepEqual(read, ['src/a.ts','src/b.ts']);
});
test('enforces bounds and blocks path traversal', async () => {
	assert.equal(isSensitiveSearchPath('../foo.ts'), true);
	assert.equal(isSensitiveSearchPath('src/.env.local'), true);
	assert.equal(isSensitiveSearchPath('src/example.ts'), false);
	const hits = await searchCodeEvidence({
		async findFiles() { return ['src/a.ts', 'src/b.ts']; },
		async readFile() { return 'x\nx'; },
	}, 'x', new AbortController().signal, { maxHits: 1 });
	assert.equal(hits.length, 1);
});
test('cancellation prevents all reads', async () => {
	const controller = new AbortController(); controller.abort();
	let reads = 0;
	const hits = await searchCodeEvidence({
		async findFiles() { return ['src/a.ts']; },
		async readFile() { reads++; return 'hello'; },
	}, 'hello', controller.signal);
	assert.deepEqual(hits, []);
	assert.equal(reads, 0);
});
