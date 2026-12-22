/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

// Run with: pnpm test (node --test, TypeScript type stripping)
// The `.agent.md` personas are data; this keeps them in step with the role map in router.ts.
// Upstream's prompt validator checks the same files in the integration tests.
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { ROLES } from '../router.ts';

const EXTENSION_ROOT = join(import.meta.dirname, '..', '..');

interface Persona {
	readonly path: string;
	readonly name: string;
	readonly handoffAgents: readonly string[];
	readonly tools: readonly string[];
	readonly model?: string;
}

function readPersonas(): Persona[] {
	const manifest = JSON.parse(readFileSync(join(EXTENSION_ROOT, 'package.json'), 'utf8')) as { contributes: { chatAgents: { path: string }[] } };
	return manifest.contributes.chatAgents.map(({ path }) => {
		// A checkout made before the `eol=lf` rule in .gitattributes can still have CRLF (B3).
		const text = readFileSync(join(EXTENSION_ROOT, path), 'utf8').replaceAll('\r\n', '\n');
		const header = /^---\n(?<header>[\s\S]*?)\n---\n/.exec(text)?.groups?.header ?? '';
		return {
			path,
			name: /^name: (?<name>.+)$/m.exec(header)?.groups?.name ?? '',
			handoffAgents: [...header.matchAll(/^ {4}agent: (?<agent>.+)$/gm)].map(m => m.groups?.agent ?? ''),
			model: /^model: (?<model>.+)$/m.exec(header)?.groups?.model,
			tools: JSON.parse((/^tools: (?<tools>.+)$/m.exec(header)?.groups?.tools ?? '[]').replaceAll('\'', '"')) as string[],
		};
	});
}

/**
 * Each persona's role and the role its handoff button goes to: the handoff chain of the role map,
 * then the Tutor, whose answers can be handed to the Coder (the `@cognify` Tutor commands suggest no handoff).
 */
const PERSONA_HANDOFFS: readonly (readonly [string, string])[] = [
	...ROLES.filter(r => r.handoffTo).map(r => [r.id, r.handoffTo!] as const),
	['tutor', 'coder'],
];

describe('role personas (S2-14)', () => {
	test('one persona per role in the handoff chain and one for the Tutor, with handoffs that follow the role map', () => {
		const personaName = (roleId: string) => `Cognify ${ROLES.find(r => r.id === roleId)?.name}`;
		const expected = PERSONA_HANDOFFS.map(([roleId, handoffTo]) => ({
			path: `./agents/${roleId}.agent.md`,
			name: personaName(roleId),
			handoffAgents: [personaName(handoffTo)],
		}));
		assert.deepEqual(readPersonas().map(({ path, name, handoffAgents }) => ({ path, name, handoffAgents })), expected);
	});

	test('the Planner, Reviewer and Tutor are read-only; the Coder and Tester can edit and run commands; all can query the project model', () => {
		assert.deepEqual(
			Object.fromEntries(readPersonas().map(p => [p.name, p.tools])),
			{
				'Cognify Planner': ['search', 'read', 'vscode.cognify-ai/projectModel'],
				'Cognify Coder': ['search', 'read', 'edit', 'execute', 'vscode.cognify-ai/projectModel'],
				'Cognify Reviewer': ['search', 'read', 'vscode.cognify-ai/projectModel'],
				'Cognify Tester': ['search', 'read', 'edit', 'execute', 'vscode.cognify-ai/projectModel'],
				'Cognify Tutor': ['search', 'read', 'vscode.cognify-ai/projectModel'],
			},
		);
	});

	test('each persona runs on its role\'s Cognify model, so agent mode goes through the router (S3-05)', () => {
		// `Cognify · <Role>`, as modelProvider.ts registers it; agent files reference models as `<name> (<vendor>)`.
		assert.deepStrictEqual(
			readPersonas().map(p => [p.name, p.model]),
			PERSONA_HANDOFFS.map(([roleId]) => ROLES.find(r => r.id === roleId)!.name).map(name => [`Cognify ${name}`, `Cognify · ${name} (cognify)`]),
		);
	});
});
