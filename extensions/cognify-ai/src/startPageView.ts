/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

// The Cognify start page's markup (Sprint 7, S7-07). No `vscode` import, so it is unit-tested
// under plain Node; startPage.ts supplies the strings, the state and the webview.

/** The actions the page can ask for. Anything else from the webview is ignored. */
export const START_PAGE_ACTIONS = ['newProject', 'openFolder', 'runProject', 'askCognify', 'tour', 'checkAiSetup', 'checkEnvironment'] as const;
export type StartPageAction = typeof START_PAGE_ACTIONS[number];

export type StartPageMessage =
	| { readonly type: 'action'; readonly id: StartPageAction }
	| { readonly type: 'recent'; readonly index: number }
	| { readonly type: 'showOnStartup'; readonly value: boolean };

export interface StartPageItem {
	readonly title: string;
	readonly detail: string;
}

export interface StartPageStrings {
	readonly productName: string;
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
	.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
	.columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 0 32px; }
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
	.row .title { flex: none; color: var(--vscode-textLink-foreground); }
	.row .detail { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--vscode-descriptionForeground); }
	.empty { color: var(--vscode-descriptionForeground); }
	footer { margin-top: 32px; color: var(--vscode-descriptionForeground); }
	footer label { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
`;

const SCRIPT = `
	const vscode = acquireVsCodeApi();
	for (const element of document.querySelectorAll('[data-action]')) {
		element.addEventListener('click', () => vscode.postMessage({ type: 'action', id: element.dataset.action }));
	}
	for (const element of document.querySelectorAll('[data-recent]')) {
		element.addEventListener('click', () => vscode.postMessage({ type: 'recent', index: Number(element.dataset.recent) }));
	}
	const startup = document.getElementById('show-on-startup');
	startup.addEventListener('change', () => vscode.postMessage({ type: 'showOnStartup', value: startup.checked }));
`;

/** The start page as an HTML document. Every string is escaped. */
export function renderStartPage(model: StartPageModel): string {
	const { strings } = model;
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
<body>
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
		<footer><label><input type="checkbox" id="show-on-startup"${model.showOnStartup ? ' checked' : ''}>${escapeHtml(strings.showOnStartup)}</label></footer>
	</div>
	<script nonce="${model.nonce}">${SCRIPT}</script>
</body>
</html>`;
}
