/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

// Run with: npm test (node --test, TypeScript type stripping; Node >= 22.18)
import { strict as assert } from 'node:assert';
import { describe, test } from 'node:test';
import { DEFAULT_APPEARANCE, gradient, parseStartPageMessage, renderStartPage, START_PAGE_ACTIONS, type StartPageModel, type StartPageStrings } from '../startPageView.ts';

const strings: StartPageStrings = {
	productName: 'Cognify IDE', tagline: 'Tagline', start: 'Start', recent: 'Recent', noRecent: 'None yet', guides: 'Guides',
	background: 'Background', solid: 'Solid', showOnStartup: 'Show on startup', runUnavailable: 'No project',
	actions: Object.fromEntries(START_PAGE_ACTIONS.map(id => [id, { title: `T:${id}`, detail: `D:${id}` }])) as StartPageStrings['actions'],
};
const model = (overrides: Partial<StartPageModel>): StartPageModel => ({ strings, hasProject: true, recent: [], showOnStartup: true, iconUri: 'icon:uri', cspSource: 'csp:source', nonce: 'abc', ...overrides });

/** What a reader of the page meets: its controls in order, with their state. */
function outline(html: string): string[] {
	return [...html.matchAll(/<button class="(?<kind>card|row)[^"]*" data-(?<attribute>action|recent)="(?<value>[^"]*)"[^>]*?(?<disabled> disabled)?><span class="title">(?<title>[^<]*)<\/span><span class="detail">(?<detail>[^<]*)</g)]
		.map(match => `${match.groups!.kind} ${match.groups!.attribute}=${match.groups!.value}${match.groups!.disabled ? ' disabled' : ''}: ${match.groups!.title} | ${match.groups!.detail}`);
}

describe('Start page (S7-07)', () => {
	test('lists the actions, recent folders and guides, escapes text, and disables Run without a project', () => {
		const html = renderStartPage(model({ hasProject: false, showOnStartup: false, recent: [{ title: '<b>shop</b>', detail: 'C:\\work & "play"' }] }));
		assert.deepEqual({
			outline: outline(html),
			showOnStartupChecked: /id="show-on-startup" checked/.test(html),
			empty: outline(renderStartPage(model({}))).filter(line => line.includes('recent') || line.includes('runProject')),
			policy: /Content-Security-Policy" content="(?<policy>[^"]*)"/.exec(html)?.groups?.policy,
		}, {
			outline: [
				'card action=newProject: T:newProject | D:newProject',
				'card action=openFolder: T:openFolder | D:openFolder',
				'card action=runProject disabled: T:runProject | No project',
				'card action=askCognify: T:askCognify | D:askCognify',
				'row recent=0: &#60;b&#62;shop&#60;/b&#62; | C:\\work &#38; &#34;play&#34;',
				'row action=tour: T:tour | D:tour',
				'row action=checkAiSetup: T:checkAiSetup | D:checkAiSetup',
				'row action=checkEnvironment: T:checkEnvironment | D:checkEnvironment',
			],
			showOnStartupChecked: false,
			empty: ['card action=runProject: T:runProject | D:runProject'],
			policy: `default-src 'none'; img-src csp:source data:; style-src 'nonce-abc'; script-src 'nonce-abc';`,
		});
	});

	test('limits background changes to the built-in presets', () => {
		for (const value of ['solid', 'aurora', 'neural', 'glass']) {
			const message = { type: 'background', value };
			assert.deepEqual(parseStartPageMessage(message, 0), message);
			assert.ok(renderStartPage(model({ background: value })).includes('value="' + value + '" selected'));
		}
		assert.equal(parseStartPageMessage({ type: 'background', value: 'url(file:)' }, 0), undefined);
		assert.ok(renderStartPage(model({ background: '<script>' })).includes('value="aurora" selected'));
	});

	test('accepts bounded mixes and refuses injected CSS, invalid images and out-of-range values', () => {
		const apply = { type: 'apply', background: 'mix', value: DEFAULT_APPEARANCE };
		assert.equal(parseStartPageMessage(apply, 0)?.type, 'apply');
		for (const change of [{ colors: ['#001122', 'url(file:)'] }, { colors: [] }, { angle: -1 }, { intensity: 101 }, { style: 'url' }, { workspace: 1 }]) {
			assert.equal(parseStartPageMessage({ ...apply, value: { ...apply.value, ...change } }, 0), undefined);
		}
		assert.equal(parseStartPageMessage({ ...apply, background: 'custom', image: 'data:image/svg+xml,unsafe' }, 0), undefined);
		assert.equal(gradient(DEFAULT_APPEARANCE), 'linear-gradient(135deg, #021959, #00c4fa, #7101fc)');
		assert.match(gradient({ ...DEFAULT_APPEARANCE, style: 'mesh' }), /radial-gradient/);
	});

	test('accepts only the messages the page can send', () => {
		assert.deepEqual([
			{ type: 'action', id: 'newProject' }, { type: 'action', id: 'workbench.action.quit' }, { type: 'recent', index: 1 }, { type: 'recent', index: 2 },
			{ type: 'recent', index: -1 }, { type: 'showOnStartup', value: false }, { type: 'showOnStartup', value: 'no' }, 'action', null,
		].map(message => parseStartPageMessage(message, 2)), [
			{ type: 'action', id: 'newProject' }, undefined, { type: 'recent', index: 1 }, undefined,
			undefined, { type: 'showOnStartup', value: false }, undefined, undefined, undefined,
		]);
	});
});
