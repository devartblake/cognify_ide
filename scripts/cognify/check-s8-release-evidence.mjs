#!/usr/bin/env node
// Sprint 8 evidence gate: CI is not installed-runtime certification.
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname, isAbsolute, relative, sep } from 'node:path';

export const GATES = Array.from({ length: 12 }, (_, i) => `A${i + 1}`);
const FORBIDDEN = /(?:sk-[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{25,}|gh[pousr]_[A-Za-z0-9]{20,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/;
export function verify(record, baseDir, fileExists = existsSync) {
	const errors = [];
	if (!record || typeof record !== 'object' || Array.isArray(record)) { return ['Evidence must be a JSON object']; }
	for (const field of ['commit', 'os', 'packageArtifact', 'sha256', 'tester', 'timestamp']) {
		if (typeof record[field] !== 'string' || !record[field].trim()) { errors.push(`Missing ${field}`); }
	}
	if (typeof record.commit === 'string' && !/^[0-9a-f]{40}$/.test(record.commit)) { errors.push('commit must be a full 40-character Git SHA'); }
	if (typeof record.sha256 === 'string' && !/^[0-9a-f]{64}$/.test(record.sha256)) { errors.push('sha256 must be a full SHA-256 digest'); }
	if (typeof record.timestamp === 'string' && !Number.isFinite(Date.parse(record.timestamp))) { errors.push('timestamp must be ISO-date-compatible'); }
	if (record.githubSignedIn !== false || record.copilotInstalled !== false) {
		errors.push('Fresh-profile evidence must explicitly confirm GitHub signed out and Copilot absent');
	}
	if (!Array.isArray(record.gates) || record.gates.length !== GATES.length) { errors.push('Exactly 12 gate records required'); }
	else {
		const ids = new Set();
		for (const gate of record.gates) {
			if (!gate || typeof gate !== 'object') { errors.push('Malformed gate record'); continue; }
			if (ids.has(gate.id)) { errors.push(`Duplicate gate ${gate.id}`); }
			ids.add(gate.id);
			if (!GATES.includes(gate.id)) { errors.push(`Unknown gate ${gate.id}`); }
			if (gate.status !== 'pass') { errors.push(`${gate.id} is not passed`); }
			if (typeof gate.note !== 'string' || !gate.note.trim()) { errors.push(`${gate.id}: missing actual result/notes`); }
			if (typeof gate.evidence !== 'string' || !gate.evidence.trim()) { errors.push(`${gate.id}: missing evidence path`); continue; }
			const absolute = resolve(baseDir, gate.evidence);
			const rel = relative(baseDir, absolute);
			if (isAbsolute(gate.evidence) || rel === '..' || rel.startsWith(`..${sep}`)) {
				errors.push(`${gate.id}: evidence path escapes certification folder`); continue;
			}
			if (!fileExists(absolute)) { errors.push(`${gate.id}: referenced evidence does not exist`); }
		}
		for (const id of GATES) { if (!ids.has(id)) { errors.push(`Missing gate ${id}`); } }
	}
	if (FORBIDDEN.test(JSON.stringify(record))) { errors.push('Possible credential in certification record'); }
	return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
	const file = process.argv[2];
	if (!file) { console.error('Usage: node check-s8-release-evidence.mjs <certification.json>'); process.exitCode = 2; }
	else {
		try {
			const record = JSON.parse(readFileSync(file, 'utf8'));
			const errors = verify(record, dirname(resolve(file)));
			for (const error of errors) { console.error(`FAIL: ${error}`); }
			if (errors.length) { process.exitCode = 1; }
			else { console.log('Sprint 8 evidence gate passed: A1-A12 independently documented.'); }
		} catch { console.error('FAIL: Unable to parse certification evidence.'); process.exitCode = 1; }
	}
}
