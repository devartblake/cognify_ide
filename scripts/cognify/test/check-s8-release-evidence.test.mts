/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GATES, verify } from '../check-s8-release-evidence.mts';

const good = () => ({
	commit: 'a'.repeat(40),
	os: 'Windows 11',
	packageArtifact: 'Cognify.exe',
	sha256: 'a'.repeat(64),
	tester: 'QA',
	timestamp: '2026-12-24T00:00:00Z',
	githubSignedIn: false,
	copilotInstalled: false,
	gates: GATES.map(id => ({ id, status: 'pass', note: 'Actual result reviewed', evidence: `logs/${id}.txt` })),
});

test('all 12 gates require valid evidence', () => assert.deepEqual(verify(good(), '/tmp/evidence', () => true), []));
test('unverified gates fail', () => {
	const record = good();
	record.gates[0].status = 'unverified';
	assert.match(verify(record, '/tmp', () => true).join(','), /A1 is not passed/);
});
test('missing evidence files fail', () => assert.equal(verify(good(), '/tmp', () => false).length, 12));
test('duplicate gates fail', () => {
	const record = good();
	record.gates[1].id = 'A1';
	assert.match(verify(record, '/tmp', () => true).join(','), /Duplicate gate A1/);
});
test('path traversal is rejected', () => {
	const record = good();
	record.gates[0].evidence = '../escape';
	assert.match(verify(record, '/tmp', () => true).join(','), /escapes certification folder/);
});
test('credentials are rejected', () => {
	const record = good();
	record.gates[0].note = 'sk-' + 'x'.repeat(32);
	assert.match(verify(record, '/tmp', () => true).join(','), /Possible credential/);
});
test('signed-in evidence is not an independent-profile proof', () => {
	const record = good();
	record.githubSignedIn = true;
	assert.match(verify(record, '/tmp', () => true).join(','), /signed out/);
});
