/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BoundedAgentRuntime } from '../boundedAgentRuntime.ts';
import { ToolPermissionBroker } from '../toolBroker.ts';
import type { AgentPlan } from '../agentRuntimeContract.ts';

const plan: AgentPlan = { id: 'p1', steps: [
	{ id: 'plan', description: 'Inspect requirements' },
	{ id: 'read', description: 'Read evidence', tool: { id: 'r1', kind: 'read', summary: 'Read one file', workspaceRelativePath: 'src/a.ts' } },
] };
test('agent cannot bypass denied broker action', async () => {
	let ran = 0;
	const broker = new ToolPermissionBroker({ async approve() { return 'deny'; } }, { async run() { ran++; } });
	const runtime = new BoundedAgentRuntime(broker, () => true);
	const events = [];
	for await (const event of runtime.run(plan, new AbortController().signal)) { events.push(event); }
	assert.equal(ran, 0);
	assert.equal(events.at(-1)?.type, 'stopped');
	assert.deepEqual((await runtime.recover('p1'))?.completedStepIds, ['plan']);
	assert.equal((await runtime.recover('p1'))?.status, 'paused');
});
test('bounded approved run completes once and blocks replay', async () => {
	let ran = 0;
	const broker = new ToolPermissionBroker({ async approve() { return 'allow-once'; } }, { async run() { ran++; return true; } });
	const runtime = new BoundedAgentRuntime(broker, () => true);
	const events = [];
	for await (const event of runtime.run(plan, new AbortController().signal)) { events.push(event); }
	assert.equal(ran, 1);
	assert.equal(events.at(-1)?.type, 'stopped');
	assert.equal((await runtime.recover('p1'))?.status, 'complete');
	for await (const _ of runtime.run(plan, new AbortController().signal)) { /* must not replay */ }
	assert.equal(ran, 1);
});
test('invalid plan never invokes tool', async () => {
	const broker = new ToolPermissionBroker({ async approve() { throw new Error('unexpected'); } }, { async run() { throw new Error('unexpected'); } });
	const runtime = new BoundedAgentRuntime(broker, () => true, 1);
	const events = [];
	for await (const event of runtime.run(plan, new AbortController().signal)) { events.push(event); }
	assert.deepEqual(events, [{ type: 'stopped', reason: 'failed' }]);
});
