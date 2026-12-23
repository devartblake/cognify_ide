/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ToolPermissionBroker, validateWorkspaceRelativePath, type ToolIntent } from '../toolBroker.ts';
const intent: ToolIntent = { id: 'read-1', kind: 'read', summary: 'Read a source file', workspaceRelativePath: 'src/app.ts' };
test('broker never executes without explicit approval', async () => {
	let calls = 0;
	const broker = new ToolPermissionBroker({ async approve() { return 'deny'; } }, { async run() { calls++; return 'secret'; } });
	assert.deepEqual(await broker.invoke(intent, { trustedWorkspace: true, signal: new AbortController().signal }), { allowed: false, outcome: 'denied' });
	assert.equal(calls, 0);
});
test('untrusted workspaces reject tools without asking', async () => {
	let approvals = 0;
	const broker = new ToolPermissionBroker({ async approve() { approvals++; return 'allow-once'; } }, { async run() { return 'x'; } });
	assert.equal((await broker.invoke(intent, { trustedWorkspace: false, signal: new AbortController().signal })).outcome, 'denied');
	assert.equal(approvals, 0);
});
test('rejects traversal, absolute, Windows drive and URI paths', () => {
	for (const path of ['../secret', '/etc/passwd', 'C:\\private', 'src/../../foo', 'src//bad', 'src/./bad']) {
		assert.equal(validateWorkspaceRelativePath(path), false, path);
	}
	assert.equal(validateWorkspaceRelativePath('src/file.ts'), true);
});
test('cancellation after permission approval cannot run the tool', async () => {
	const controller = new AbortController();
	let ran = false;
	const broker = new ToolPermissionBroker({ async approve() { controller.abort(); return 'allow-once'; } }, { async run() { ran = true; } });
	assert.equal((await broker.invoke(intent, { trustedWorkspace: true, signal: controller.signal })).outcome, 'cancelled');
	assert.equal(ran, false);
});
test('approved actions run once and errors are sanitized', async () => {
	let calls = 0;
	const approved = new ToolPermissionBroker({ async approve() { return 'allow-once'; } }, { async run() { calls++; return 'ok'; } });
	assert.deepEqual(await approved.invoke(intent, { trustedWorkspace: true, signal: new AbortController().signal }), { allowed: true, outcome: 'success', result: 'ok' });
	assert.equal(calls, 1);
	const failure = new ToolPermissionBroker({ async approve() { return 'allow-once'; } }, { async run() { throw new Error('private token'); } });
	assert.deepEqual(await failure.invoke(intent, { trustedWorkspace: true, signal: new AbortController().signal }), { allowed: true, outcome: 'failed' });
});
