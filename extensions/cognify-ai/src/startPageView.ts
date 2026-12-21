/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

// The Cognify start page's markup (Sprint 7, S7-07). No `vscode` import, so it is unit-tested
// under plain Node; startPage.ts supplies the strings, the state and the webview.

/** The actions the page can ask for. Anything else from the webview is ignored. */
export const START_PAGE_ACTIONS = ['newProject', 'openFolder', 'runProject', 'askCognify', 'tour', 'checkAiSetup', 'checkEnvironment'] as const;
export type StartPageAction = typeof START_PAGE_ACTIONS[number];

const BACKGROUNDS = ['aurora', 'neural', 'glass', 'solid'] as const;
type Background = typeof BACKGROUNDS[number];

function isBackground(value: unknown): value is Background {
	return BACKGROUNDS.some(background => background === value);
}

export type StartPageMessage =
	| { readonly type: 'background'; readonly value: Background }
	| { readonly type: 'action'; readonly id: StartPageAction }
	| { readonly type: 'recent'; readonly index: number }
	| { readonly type: 'showOnStartup'; readonly value: boolean };

export interface StartPageItem {
	readonly title: string;
	readonly detail: string;
}

export interface StartPageStrings {
	readonly productName: string;
	readonly background: string;
	readonly solid: string;
	readonly tagline: string;
	readonly start: string;
	readonly recent: string;
	readonly noRecent: string;
	readonly guides: string;
	readonly showOnStartup: string;
	/** Shown under Run Project when no Cognify project is open. */
	readonly runUnavailable: string;
	readonly actions: Readonly<Record<StartPageAction, StartPageItem>>;
}

export interface StartPageModel {
	readonly background?: string;
	readonly strings: StartPageStrings;
	/** Whether a trusted Cognify project is open, so Run Project can work. */
	readonly hasProject: boolean;
	readonly recent: readonly StartPageItem[];
	readonly showOnStartup: boolean;
	readonly iconUri: string;
	readonly cspSource: string;
	readonly nonce: string;
}

/** Reads a message posted by the page, or `undefined` when it isn't one the page can send. */
export function parseStartPageMessage(message: unknown, recentCount: number): StartPageMessage | undefined {
	if (typeof message !== 'object' || message === null) {
		return undefined;
	}
	const { type, id, index, value } = message as { type?: unknown; id?: unknown; index?: unknown; value?: unknown };
	if (type === 'background' && isBackground(value)) {
		return { type, value };
	}
	if (type === 'action' && typeof id === 'string' && (START_PAGE_ACTIONS as readonly string[]).includes(id)) {
		return { type, id: id as StartPageAction };
	}
	if (type === 'recent' && typeof index === 'number' && Number.isInteger(index) && index >= 0 && index < recentCount) {
		return { type, index };
	}
	if (type === 'showOnStartup' && typeof value === 'boolean') {
		return { type, value };
	}
	return undefined;
}

function escapeHtml(text: string): string {
	return text.replace(/[&<>"']/g, character => `&#${character.charCodeAt(0)};`);
}

const PRIMARY_ACTIONS: readonly StartPageAction[] = ['newProject', 'openFolder', 'runProject', 'askCognify'];
const GUIDE_ACTIONS: readonly StartPageAction[] = ['tour', 'checkAiSetup', 'checkEnvironment'];

const STYLE = `
	body { padding: 0; margin: 0; color: var(--vscode-foreground); background: var(--vscode-editor-background); font-family: var(--vscode-font-family); font-size: var(--vscode-font-size); }
	.page { max-width: 880px; margin: 0 auto; padding: 32px 24px 48px; }
	header { display: flex; align-items: center; gap: 16px; padding: 24px; border-radius: 8px; background: linear-gradient(135deg, #021959 0%, #0A1322 100%); color: #FFFFFF; }
	header .mark { width: 48px; height: 48px; flex: none; padding: 6px; box-sizing: border-box; border-radius: 8px; background: #FFFFFF; }
	header h1 { margin: 0; font-size: 26px; font-weight: 600; line-height: 1.2; }
	header p { margin: 4px 0 0; color: #C5D4F0; }
	h2 { margin: 32px 0 12px; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--vscode-descriptionForeground); }
	.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(190px, 100%), 1fr)); gap: 12px; }
	.columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap: 0 32px; }
	button { font: inherit; color: inherit; text-align: left; cursor: pointer; }
	button:focus-visible, input:focus-visible { outline: 1px solid var(--vscode-focusBorder); outline-offset: 2px; }
	.card { display: block; padding: 16px; border-radius: 8px; border: 1px solid var(--vscode-widget-border, var(--vscode-contrastBorder, transparent)); background: var(--vscode-editorWidget-background); }
	.card:hover:not(:disabled) { background: var(--vscode-list-hoverBackground); }
	.card.primary { background: var(--vscode-button-background); color: var(--vscode-button-foreground); border-color: var(--vscode-button-border, transparent); }
	.card.primary:hover { background: var(--vscode-button-hoverBackground); }
	.card:disabled { cursor: default; opacity: 0.6; }
	.card .title { display: block; font-size: 14px; font-weight: 600; }
	.card .detail { display: block; margin-top: 4px; color: var(--vscode-descriptionForeground); }
	.card.primary .detail { color: inherit; opacity: 0.9; }
	ul { list-style: none; margin: 0; padding: 0; }
	.row { display: flex; align-items: baseline; gap: 12px; width: 100%; padding: 6px 8px; margin: 0 -8px; border: 0; border-radius: 4px; background: transparent; }
	.row:hover { background: var(--vscode-list-hoverBackground); }
	.row .title { max-width: 65%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: none; color: var(--vscode-textLink-foreground); }
	.row .detail { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--vscode-descriptionForeground); }
	.empty { color: var(--vscode-descriptionForeground); }
	body { overflow-wrap: anywhere; }
	footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; margin-top: 32px; color: var(--vscode-descriptionForeground); }
	footer label { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
	select { font: inherit; padding: 5px 10px; color: var(--vscode-dropdown-foreground); background: var(--vscode-dropdown-background); border: 1px solid var(--vscode-dropdown-border, currentColor); border-radius: 5px; }
	select:focus-visible { outline: 2px solid var(--vscode-focusBorder); outline-offset: 2px; }
	.art { display: none; }
	@media (forced-colors: none) {
		body:is(.vscode-dark, .vscode-light):not([data-background="solid"]) {
			--surface: color-mix(in srgb, var(--vscode-editor-background) 90%, transparent);
			--cyan: #00c4fa55;
			--violet: #874dff57;
			--edge: color-mix(in srgb, var(--vscode-foreground) 18%, transparent);
		}
		body.vscode-light:not([data-background="solid"]) { --cyan: #00a9d72e; --violet: #7101fc21; }
		body:is(.vscode-dark, .vscode-light)[data-background="aurora"] {
			background-image: radial-gradient(ellipse 75% 40% at 0% 8%, var(--cyan), transparent 88%),
				radial-gradient(ellipse 65% 50% at 100% 12%, var(--violet), transparent 85%),
				radial-gradient(ellipse 75% 35% at 70% 108%, var(--cyan), transparent);
			background-attachment: fixed;
		}
		body:is(.vscode-dark, .vscode-light)[data-background="glass"] {
			background-image: linear-gradient(155deg, var(--violet), transparent 50%),
				radial-gradient(ellipse at 80% 45%, var(--cyan), transparent 70%);
			background-attachment: fixed;
		}
		body:is(.vscode-dark, .vscode-light)[data-background="neural"] .art {
			display: block; position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; color: var(--vscode-textLink-foreground); opacity: 0.45;
		}
		body:is(.vscode-dark, .vscode-light):not([data-background="solid"]) .page {
			position: relative; display: grid; gap: 20px;
		}
		body:is(.vscode-dark, .vscode-light):not([data-background="solid"]) :is(header, main, footer) {
			background: var(--surface); color: var(--vscode-foreground); border: 1px solid var(--edge); border-radius: 16px; padding: clamp(14px, 3vw, 26px); margin: 0;
		}
		body:is(.vscode-dark, .vscode-light):not([data-background="solid"]) header { justify-content: center; }
		body:is(.vscode-dark, .vscode-light):not([data-background="solid"]) header p { color: var(--vscode-descriptionForeground); }
		body[data-background="glass"]:is(.vscode-dark, .vscode-light) :is(header, main, footer) {
			background: color-mix(in srgb, var(--vscode-editor-background) 80%, transparent);
			box-shadow: inset 0 1px 0 #ffffff29, 0 12px 32px #00173512;
		}
	}
	main > h2 { margin-top: 0; }
	main { margin-top: 24px; }
	@media (max-width: 460px) {
		.page { padding: 16px 12px; }
		header { flex-direction: column; text-align: center; }
		.row { flex-wrap: wrap; gap: 4px; margin: 0; }
		.row .title { max-width: 100%; }
	}
	body:is(.vscode-high-contrast, .vscode-high-contrast-light) header { background: var(--vscode-editor-background); color: inherit; }
	body:is(.vscode-high-contrast, .vscode-high-contrast-light) header p { color: inherit; }
`;

const SCRIPT = `
	const vscode = acquireVsCodeApi();
	for (const element of document.querySelectorAll('[data-action]')) {
		element.addEventListener('click', () => vscode.postMessage({ type: 'action', id: element.dataset.action }));
	}
	for (const element of document.querySelectorAll('[data-recent]')) {
		element.addEventListener('click', () => vscode.postMessage({ type: 'recent', index: Number(element.dataset.recent) }));
	}
	const background = document.getElementById('background');
	window.addEventListener('message', event => {
		const message = event.data;
		if (message?.type === 'background') {
			background.value = message.value;
			if (!background.value) {
				background.value = 'aurora';
			}
			document.body.dataset.background = background.value;
		}
	});
	background.addEventListener('change', () => {
		document.body.dataset.background = background.value;
		vscode.postMessage({ type: 'background', value: background.value });
	});
	const startup = document.getElementById('show-on-startup');
	startup.addEventListener('change', () => vscode.postMessage({ type: 'showOnStartup', value: startup.checked }));
`;

/** The start page as an HTML document. Every string is escaped. */
export function renderStartPage(model: StartPageModel): string {
	const { strings } = model;
	const background = isBackground(model.background) ? model.background : 'aurora';
	const labels = { aurora: 'Aurora', neural: 'Neural', glass: 'Glass', solid: strings.solid };
	const options = BACKGROUNDS.map(value => `<option value="${value}"${value === background ? ' selected' : ''}>${escapeHtml(labels[value])}</option>`).join('');
	const cards = PRIMARY_ACTIONS.map(id => {
		const unavailable = id === 'runProject' && !model.hasProject;
		const detail = unavailable ? strings.runUnavailable : strings.actions[id].detail;
		return `<button class="card${id === 'newProject' ? ' primary' : ''}" data-action="${id}"${unavailable ? ' disabled' : ''}><span class="title">${escapeHtml(strings.actions[id].title)}</span><span class="detail">${escapeHtml(detail)}</span></button>`;
	}).join('\n\t\t\t');
	const row = (attribute: string, item: StartPageItem) => `<li><button class="row" ${attribute}><span class="title">${escapeHtml(item.title)}</span><span class="detail">${escapeHtml(item.detail)}</span></button></li>`;
	const recent = model.recent.length
		? `<ul>${model.recent.map((item, index) => row(`data-recent="${index}" title="${escapeHtml(item.detail)}"`, item)).join('')}</ul>`
		: `<p class="empty">${escapeHtml(strings.noRecent)}</p>`;
	const guides = `<ul>${GUIDE_ACTIONS.map(id => row(`data-action="${id}"`, strings.actions[id])).join('')}</ul>`;
	return `<!DOCTYPE html>
<html lang="en">
<head>
	<meta charset="UTF-8">
	<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${model.cspSource}; style-src 'nonce-${model.nonce}'; script-src 'nonce-${model.nonce}';">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>${escapeHtml(strings.productName)}</title>
	<style nonce="${model.nonce}">${STYLE}</style>
</head>
<body data-background="${background}">
	<svg class="art" aria-hidden="true" viewBox="0 0 1000 700" preserveAspectRatio="none">
		<defs>
			<g id="network">
				<path fill="none" stroke="currentColor" d="M0 280L76 148L28 64L190 32L76 148L254 88L190 32L330 0M0 8L28 64L0 140L76 148L96 310L0 280M254 88L430 0"/>
				<g fill="currentColor"><circle cx="76" cy="148" r="5"/><circle cx="28" cy="64" r="3"/><circle cx="190" cy="32" r="4"/><circle cx="254" cy="88" r="3"/></g>
			</g>
		</defs>
		<use href="#network"/><use href="#network" transform="rotate(180 500 350)"/>
	</svg>
	<div class="page">
		<header>
			<img class="mark" src="${escapeHtml(model.iconUri)}" alt="">
			<div><h1>${escapeHtml(strings.productName)}</h1><p>${escapeHtml(strings.tagline)}</p></div>
		</header>
		<main>
			<h2>${escapeHtml(strings.start)}</h2>
			<div class="cards">
			${cards}
			</div>
			<div class="columns">
				<section><h2>${escapeHtml(strings.recent)}</h2>${recent}</section>
				<section><h2>${escapeHtml(strings.guides)}</h2>${guides}</section>
			</div>
		</main>
		<footer><label><input type="checkbox" id="show-on-startup"${model.showOnStartup ? ' checked' : ''}>${escapeHtml(strings.showOnStartup)}</label>
			<label>${escapeHtml(strings.background)} <select id="background">${options}</select></label>
		</footer>
	</div>
	<script nonce="${model.nonce}">${SCRIPT}</script>
</body>
</html>`;
}
