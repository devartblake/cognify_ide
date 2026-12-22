/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

// The Cognify start page's markup (Sprint 7, S7-07). No `vscode` import, so it is unit-tested
// under plain Node; startPage.ts supplies the strings, the state and the webview.

/** The actions the page can ask for. Anything else from the webview is ignored. */
export const START_PAGE_ACTIONS = ['newProject', 'openFolder', 'runProject', 'askCognify', 'tour', 'checkAiSetup', 'checkEnvironment'] as const;
export type StartPageAction = typeof START_PAGE_ACTIONS[number];

const BACKGROUNDS = ['aurora', 'neural', 'glass', 'solid', 'mix', 'custom'] as const;
type Background = typeof BACKGROUNDS[number];

function isBackground(value: unknown): value is Background {
	return BACKGROUNDS.some(background => background === value);
}

export interface Appearance {
	readonly colors: string[];
	readonly angle: number;
	readonly intensity: number;
	readonly style: 'linear' | 'radial' | 'mesh';
	readonly workspace: boolean;
}

export const DEFAULT_APPEARANCE: Appearance = {
	colors: ['#021959', '#00c4fa', '#7101fc'], angle: 135, intensity: 85, style: 'linear', workspace: false
};

export function validAppearance(input: unknown): input is Appearance {
	if (!input || typeof input !== 'object') {
		return false;
	}
	const value = input as Appearance;
	return Array.isArray(value.colors) && value.colors.length >= 2 && value.colors.length <= 4
		&& value.colors.every(color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color))
		&& Number.isInteger(value.angle) && value.angle >= 0 && value.angle <= 360
		&& Number.isInteger(value.intensity) && value.intensity >= 0 && value.intensity <= 100
		&& ['linear', 'radial', 'mesh'].includes(value.style) && typeof value.workspace === 'boolean';
}

export function gradient(value: Appearance): string {
	const { colors, angle, style } = value;
	if (style === 'mesh') {
		const points = ['0% 0%', '100% 0%', '50% 100%'];
		return colors.slice(1).map((color, i) => `radial-gradient(at ${points[i]}, ${color}, transparent 72%)`)
			.concat(`linear-gradient(${colors[0]}, ${colors[0]})`).join(', ');
	}
	return style === 'radial' ? `radial-gradient(${colors.join(', ')})` : `linear-gradient(${angle}deg, ${colors.join(', ')})`;
}

export type StartPageMessage =
	| { readonly type: 'apply'; readonly value: Appearance; readonly background: Background; readonly image?: string }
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
	readonly appearance?: Appearance;
	readonly localImport?: boolean;
	readonly images?: Partial<Record<Background, string>>;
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
	if (type === 'apply' && validAppearance(value) && 'background' in message && isBackground(message.background)) {
		const image = 'image' in message ? message.image : undefined;
		if (image !== undefined && (message.background !== 'custom' || typeof image !== 'string' ||
			image.length > 6_000_000 || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(image))) {
			return undefined;
		}
		return { type, value, background: message.background, image };
	}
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
	#wallpaper { display: none; }
	.controls { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; width: 100%; }
	.controls [hidden] { display: none; }
	.controls button { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); border: 0; padding: 6px 12px; border-radius: 5px; }
	.controls #apply { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
	.controls input { max-width: 100%; }
	@media (forced-colors: none) {
		body:is(.vscode-dark, .vscode-light):not([data-background="solid"]) {
			--surface: color-mix(in srgb, var(--vscode-editor-background) 90%, transparent);
			--edge: color-mix(in srgb, var(--vscode-foreground) 18%, transparent);
		}
		body:is(.vscode-dark, .vscode-light):not([data-background="solid"]) #wallpaper {
			display: block; position: fixed; inset: 0; background-size: cover; background-position: center; pointer-events: none;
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
	const byId = id => document.getElementById(id);
	const colors = [...document.querySelectorAll('input[type=color]')];
	const feedback = byId('feedback');
	let pendingImage;
	let generation = 0;
	function settings() {
		return {
			colors: colors.slice(0, Number(byId('count').value)).map(input => input.value),
			style: byId('style').value, angle: Number(byId('angle').value),
			intensity: Number(byId('intensity').value), workspace: byId('workspace').checked
		};
	}
	function preview() {
		const mode = background.value;
		const value = settings();
		document.body.dataset.background = mode;
		byId('mix').hidden = mode !== 'mix';
		byId('upload').hidden = mode !== 'custom';
		byId('direction').hidden = value.style !== 'linear';
		colors.forEach((input, i) => input.hidden = i >= value.colors.length);
		const layer = byId('wallpaper');
		layer.style.opacity = String(value.intensity / 100);
		const source = mode === 'custom' ? pendingImage || initial.images.custom : initial.images[mode];
		layer.style.backgroundImage = source ? 'url("' + source + '")' : 'none';
		if (mode === 'mix') {
			const stops = value.colors.join(', ');
			if (value.style === 'mesh') {
				const points = ['0% 0%', '100% 0%', '50% 100%'];
				layer.style.backgroundImage = value.colors.slice(1).map((color, i) =>
					'radial-gradient(at ' + points[i] + ', ' + color + ', transparent 72%)'
				).concat('linear-gradient(' + value.colors[0] + ', ' + value.colors[0] + ')').join(', ');
			} else {
				layer.style.backgroundImage = value.style === 'linear' ? 'linear-gradient(' + value.angle + 'deg, ' + stops + ')' : 'radial-gradient(' + stops + ')';
			}
		}
	}
	function restore(mode, value) {
		generation++;
		byId('apply').disabled = false;
		pendingImage = undefined;
		byId('file').value = '';
		background.value = mode;
		byId('count').value = value.colors.length;
		colors.forEach((input, i) => input.value = value.colors[i] || '#954bff');
		byId('style').value = value.style;
		byId('angle').value = value.angle;
		byId('intensity').value = value.intensity;
		byId('workspace').checked = value.workspace;
		feedback.textContent = '';
		preview();
	}
	byId('file').addEventListener('change', async () => {
		const file = byId('file').files[0];
		if (!file) { return; }
		const ticket = ++generation;
		byId('apply').disabled = true;
		let bitmap;
		try {
			if (!['image/jpeg','image/webp','image/png'].includes(file.type) || file.size > 12 * 1024 * 1024) { throw new Error(); }
			bitmap = await createImageBitmap(file);
			if (ticket !== generation) { return; }
			const scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
			const canvas = document.createElement('canvas');
			canvas.width = Math.max(1, Math.round(bitmap.width * scale));
			canvas.height = Math.max(1, Math.round(bitmap.height * scale));
			canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
			const data = canvas.toDataURL('image/jpeg', 0.86);
			if (!data.startsWith('data:image/jpeg;base64,') || data.length > 6000000) { throw new Error(); }
			pendingImage = data;
			feedback.textContent = 'Ready to apply';
			preview();
		} catch {
			if (ticket === generation) { feedback.textContent = 'Choose a valid PNG, JPEG or WebP up to 12 MB.'; }
		} finally {
			bitmap?.close();
			if (ticket === generation) { byId('apply').disabled = false; }
		}
	});
	document.querySelector('footer').addEventListener('input', preview);
	byId('reset').onclick = () => restore('aurora', initial.defaults);
	byId('cancel').onclick = () => restore(initial.mode, initial.value);
	byId('apply').onclick = () => {
		if (background.value === 'custom' && !pendingImage && !initial.images.custom) {
			feedback.textContent = 'Choose a wallpaper first.';
			return;
		}
		vscode.postMessage({ type: 'apply', value: settings(), background: background.value, image: background.value === 'custom' ? pendingImage : undefined });
	};
	restore(initial.mode, initial.value);
	const startup = document.getElementById('show-on-startup');
	startup.addEventListener('change', () => vscode.postMessage({ type: 'showOnStartup', value: startup.checked }));
`;

/** The start page as an HTML document. Every string is escaped. */
export function renderStartPage(model: StartPageModel): string {
	const { strings } = model;
	const background = isBackground(model.background) ? model.background : 'aurora';
	const labels = { aurora: 'Aurora', neural: 'Neural', glass: 'Glass', solid: strings.solid, mix: 'Color mixer', custom: 'Custom image' };
	const options = BACKGROUNDS.map(value => `<option value="${value}"${value === background ? ' selected' : ''}>${escapeHtml(labels[value])}</option>`).join('');
	const initial = JSON.stringify({ mode: background, value: model.appearance ?? DEFAULT_APPEARANCE, images: model.images ?? {}, defaults: DEFAULT_APPEARANCE }).replace(/</g, '\\u003c');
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
	<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${model.cspSource} data:; style-src 'nonce-${model.nonce}'; script-src 'nonce-${model.nonce}';">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>${escapeHtml(strings.productName)}</title>
	<style nonce="${model.nonce}">${STYLE}</style>
</head>
<body data-background="${background}">
	<div id="wallpaper" aria-hidden="true"></div>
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
			<div class="controls">
				<label id="upload">${model.localImport === false ? 'Import in a local window' : 'Choose wallpaper'} <input id="file" type="file"${model.localImport === false ? ' disabled' : ''} accept="image/png,image/jpeg,image/webp"></label>
				<div id="mix" class="controls">
					<label>Blend <select id="style"><option value="linear">Linear</option><option value="radial">Radial</option><option value="mesh">Mesh</option></select></label>
					<label>Colors <select id="count"><option>2</option><option>3</option><option>4</option></select></label>
					${[1, 2, 3, 4].map(i => `<input type="color" aria-label="Color ${i}">`).join('')}
					<label id="direction">Angle <input id="angle" type="range" min="0" max="360"></label>
				</div>
				<label>Intensity <input id="intensity" type="range" min="0" max="100"></label>
				<label><input id="workspace" type="checkbox">Full workspace</label>
				<button id="apply">Apply</button><button id="cancel">Cancel</button><button id="reset">Reset</button>
				<span id="feedback" role="status"></span>
			</div>
		</footer>
	</div>
	<script nonce="${model.nonce}">const initial = ${initial};${SCRIPT}</script>
</body>
</html>`;
}
