/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { MAX_PROMPT_CHARS, parseNativeAssistantMessage, renderNativeAssistantHtml } from '../nativeAssistantProtocol.ts';

describe('Native assistant protocol S8-01', () => {
	test('accepts only read-only modes and validated nonempty prompts', () => {
		assert.deepEqual(parseNativeAssistantMessage({ type: 'submit', mode: 'plan', prompt: 'Help me' }), { type: 'submit', mode: 'plan', prompt: 'Help me', attached: false, projectFacts: false });
		assert.deepEqual(parseNativeAssistantMessage({ type: 'submit', mode: 'chat', prompt: 'What?', attached: true, projectFacts: 'yes' }), { type: 'submit', mode: 'chat', prompt: 'What?', attached: true, projectFacts: false });
		assert.deepEqual(['explain', 'guide', 'fix', 'review'].map(mode => parseNativeAssistantMessage({ type: 'submit', mode, prompt: 'x' })?.type === 'submit'), [true, true, true, true]);
		for (const candidate of [null, [], { type: 'submit', mode: 'agent', prompt: 'run' }, { type: 'submit', mode: 'edit', prompt: 'write' }, { type: 'submit', mode: 'chat', prompt: ' ' }, { type: 'submit', mode: 'chat', prompt: 'x'.repeat(MAX_PROMPT_CHARS + 1) }, { type: 'execute', command: 'rm -rf /' }]) {
			assert.equal(parseNativeAssistantMessage(candidate), undefined);
		}
	});
	test('accepts cancellation and setup commands only', () => {
		assert.deepEqual(parseNativeAssistantMessage({ type: 'cancel' }), { type: 'cancel' });
		assert.deepEqual(parseNativeAssistantMessage({ type: 'checkSetup' }), { type: 'checkSetup' });
		assert.deepEqual(parseNativeAssistantMessage({ type: 'changeProvider' }), { type: 'changeProvider' });
		assert.deepEqual([parseNativeAssistantMessage({ type: 'ready' }), parseNativeAssistantMessage({ type: 'removeAttachment', text: 'ignored' })], [{ type: 'ready' }, { type: 'removeAttachment' }]);
		assert.equal(parseNativeAssistantMessage({ type: 'checkSetupAndRun' }), undefined);
	});
	test('uses restrictive CSP, accessible status, and text-only response output', () => {
		const html = renderNativeAssistantHtml('123456', 'irrelevant');
		assert.match(html, /default-src 'none'/);
		assert.match(html, /script-src 'nonce-123456'/);
		assert.match(html, /aria-live="polite"/);
		assert.match(html, /output.textContent\+=msg.text/);
		assert.doesNotMatch(html, /innerHTML|enableCommandUris|unsafe-inline/);
		assert.match(html, /option value="agent" disabled/);
		assert.match(html, /option value="edit" disabled/);
		assert.match(html, /option value="explain">Explain<.*option value="guide">Guide Me<.*option value="fix">Fix \(proposes a change\)<.*option value="review">Review</);
		assert.match(html, /changeProvider/);
		assert.match(html, /selection\.textContent/);
		assert.match(html, /aria-live="polite"/);
		assert.match(html, /event\.ctrlKey\|\|event\.metaKey/);
		assert.match(html, /this view never edits files or runs tools/);
		// Attached code is shown as text, can be removed, and is sent only while it is shown.
		assert.match(html, /attachmentText\.textContent=/);
		assert.match(html, /id="removeAttachment"/);
		assert.match(html, /attached:!attachment\.hidden/);
		assert.doesNotMatch(html, /responses use the existing model router/);
	});
});
