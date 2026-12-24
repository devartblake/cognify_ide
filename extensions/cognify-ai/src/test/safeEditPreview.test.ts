/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isReviewableEditPath, MAX_EDIT_BYTES, prepareSafeEditPreview, sha256Text } from '../safeEditPreview.ts';

const original = 'export const answer = 1;\n';
const proposal = { id: 'edit-1', workspaceRelativePath: 'src/answer.ts', expectedSha256: sha256Text(original), replacement: 'export const answer = 2;\n' };
const signal = () => new AbortController().signal;
test('constructs review-only content and metadata without writing', () => {
	const result = prepareSafeEditPreview(proposal, original, true, signal());
	assert.equal(result.outcome, 'ready');
	if (result.outcome !== 'ready') { return; }
	assert.equal(result.preview.before, original);
	assert.equal(result.preview.after, proposal.replacement);
	assert.equal(result.preview.changed, true);
	assert.equal(result.preview.beforeSha256, proposal.expectedSha256);
	assert.equal(result.preview.afterSha256, sha256Text(proposal.replacement));
});
test('rejects stale file hashes', () => assert.equal(prepareSafeEditPreview(proposal, 'changed', true, signal()).outcome, 'stale'));
test('denies untrusted workspace and missing approval metadata', () => {
	assert.equal(prepareSafeEditPreview(proposal, original, false, signal()).outcome, 'denied');
	assert.equal(prepareSafeEditPreview({ ...proposal, id: '' }, original, true, signal()).outcome, 'denied');
});
test('rejects traversal and sensitive targets', () => {
	for (const path of ['../private', 'src/../private', 'C:\\private', 'src/file.ts:stream', 'https://elsewhere', 'src/.env', 'src/.env.local', '.git/config', 'node_modules/a.ts', '.ssh/id_rsa', 'certs/key.pem']) {
		assert.equal(isReviewableEditPath(path), false, path);
	}
	assert.equal(isReviewableEditPath('src/app.ts'), true);
});
test('bounds replacement and input size', () => assert.equal(prepareSafeEditPreview({ ...proposal, replacement: 'x'.repeat(MAX_EDIT_BYTES + 1) }, original, true, signal()).outcome, 'too-large'));
test('cancelled work never exposes preview', () => {
	const controller = new AbortController();
	controller.abort();
	assert.deepEqual(prepareSafeEditPreview(proposal, original, true, controller.signal), { outcome: 'cancelled' });
});
test('no-op edit is not considered changed', () => {
	const result = prepareSafeEditPreview({ ...proposal, replacement: original }, original, true, signal());
	assert.equal(result.outcome, 'ready');
	if (result.outcome === 'ready') { assert.equal(result.preview.changed, false); }
});
