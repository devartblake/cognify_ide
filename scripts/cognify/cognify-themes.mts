/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

// Cognify Dark and Cognify Light (extensions/theme-cognify), the "Deep Navy" direction of
// DevDocs/Design/COGNIFY_VISUAL_IDENTITY.md. The themes are derived from upstream's 2026 themes,
// so every colour key upstream themes is covered: the grey ramp becomes navy-tinted, the accent
// becomes the logo's cyan, AI surfaces (chat, agents) take the logo's violet, and the syntax
// colours are Cognify's. After an upstream import, write the themes again to pick up new keys.
//
//   node scripts/cognify/cognify-themes.mts            checks the committed themes and their contrast
//   node scripts/cognify/cognify-themes.mts --write    writes the themes
//   node scripts/cognify/cognify-themes.mts --tokens   prints the token table for the design spec
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

type ThemeKind = 'dark' | 'light';

interface Oklch {
	readonly lightness: number;
	readonly chroma: number;
	readonly hue: number;
}

interface TokenRule {
	readonly name?: string;
	readonly scope?: string | readonly string[];
	readonly settings: { readonly foreground?: string; readonly fontStyle?: string };
}

interface ThemeSource {
	readonly include?: string;
	readonly colors?: Record<string, string>;
	readonly tokenColors?: readonly TokenRule[];
	readonly semanticTokenColors?: Record<string, string>;
}

interface FlatTheme {
	readonly colors: Record<string, string>;
	readonly tokenColors: readonly TokenRule[];
	readonly semanticTokenColors: Record<string, string>;
}

interface ContrastCheck {
	readonly foreground: string;
	readonly background: string;
	readonly ratio: number;
}

const root = resolve(import.meta.dirname, '../..');

/** The logo's colours as hue and strength: cyan #00C4FA and violet #7101FC. */
const CYAN = { hue: 222, chroma: 0.145 };
const VIOLET = { hue: 292, chroma: 0.25 };
/** The neutral ramp's tint, from the logo's navy #021959. */
const NAVY = { hue: 262, darkChroma: 0.034, lightChroma: 0.012 };
/** Colour keys of Cognify's AI surfaces, where the accent is violet. */
const AI_KEYS = /^(chat\.|agents|inlineChat\.)/;
const SELECTION = 'editor.selectionBackground';
/** The least contrast for text (WCAG 2 AA). */
const TEXT_CONTRAST = 4.5;

/** Upstream colours that the remapping leaves black, where Cognify uses its accent. */
const ACCENT_KEYS: Record<ThemeKind, readonly string[]> = {
	dark: [],
	light: ['tab.activeBorderTop', 'panelTitle.activeBorder', 'activityBar.activeBorder', 'activityBarTop.activeBorder'],
};

/** Upstream's syntax colours and Cognify's replacements. */
const SYNTAX: Record<ThemeKind, Record<string, string>> = {
	dark: {
		'#8B949E': '#7C8AA8', '#FF7B72': '#B39DFF', '#79C0FF': '#82B9FF', '#FFA657': '#56D6BE', '#C9D1D9': '#D5DCEA', '#D2A8FF': '#5CCFF5',
		'#7EE787': '#9BDDA6', '#A5D6FF': '#EDB583', '#FFA198': '#F28B82',
		'#569CD6': '#B39DFF', '#C586C0': '#D592F0', '#DCDCAA': '#5CCFF5', '#9CDCFE': '#C5D4F0', '#4EC9B0': '#56D6BE',
		'#CE9178': '#EDB583', '#B5CEA8': '#9BDDA6', '#6A9955': '#7C8AA8', '#4FC1FF': '#82B9FF', '#D7BA7D': '#E5C785',
		'#D16969': '#F28B82', '#D4D4D4': '#D5DCEA', '#808080': '#8793AD', '#C8C8C8': '#C5D4F0', '#6796E6': '#82B9FF',
	},
	light: {
		'#6E7781': '#647089', '#CF222E': '#6A1FE0', '#0550AE': '#1D5FD1', '#953800': '#0F766E', '#1F2328': '#1B2437', '#8250DF': '#00708F',
		'#116329': '#1A7F3C', '#0A3069': '#9A4B12', '#82071E': '#B4233A', '#57606A': '#586479',
		'#0000FF': '#6A1FE0', '#AF00DB': '#A21CAF', '#795E26': '#00708F', '#001080': '#1E2A4A', '#267F99': '#0F766E',
		'#A31515': '#9A4B12', '#098658': '#1A7F3C', '#008000': '#647089', '#0070C1': '#1D5FD1', '#811F3F': '#B4233A',
		'#800000': '#6A1FE0', '#E50000': '#0B6B8F', '#0451A5': '#1D5FD1', '#000000': '#1B2437', '#000080': '#1E2A4A',
	},
};

/** Backgrounds with the text drawn on them. */
const TEXT_ON_FILL: readonly (readonly [background: string, foreground: string])[] = [
	['button.background', 'button.foreground'], ['button.hoverBackground', 'button.foreground'],
	['badge.background', 'badge.foreground'], ['activityBarBadge.background', 'activityBarBadge.foreground'],
	['extensionButton.prominentBackground', 'extensionButton.prominentForeground'],
	['extensionButton.prominentHoverBackground', 'extensionButton.prominentForeground'],
	['quickInputList.focusBackground', 'quickInputList.focusForeground'],
	['statusBarItem.remoteBackground', 'statusBarItem.remoteForeground'],
	['statusBarItem.prominentBackground', 'statusBarItem.prominentForeground'],
	['statusBar.debuggingBackground', 'statusBar.debuggingForeground'],
	['agentsBadge.background', 'agentsBadge.foreground'], ['agentsUnreadBadge.background', 'agentsUnreadBadge.foreground'],
	['inputOption.activeBackground', 'inputOption.activeForeground'],
];

/** Text colours with the surface they are read on. */
const TEXT_ON_SURFACE: readonly (readonly [foreground: string, background: string])[] = [
	['foreground', 'sideBar.background'], ['editor.foreground', 'editor.background'], ['descriptionForeground', 'sideBar.background'],
	['textLink.foreground', 'editor.background'], ['editorLineNumber.foreground', 'editor.background'],
	['tab.inactiveForeground', 'tab.inactiveBackground'], ['statusBar.foreground', 'statusBar.background'],
	['activityBar.inactiveForeground', 'activityBar.background'], ['input.placeholderForeground', 'input.background'],
	['titleBar.activeForeground', 'titleBar.activeBackground'], ['list.highlightForeground', 'sideBar.background'],
	['panelTitle.inactiveForeground', 'panel.background'], ['breadcrumb.foreground', 'breadcrumb.background'],
];

function toLinear(channel: number): number {
	return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function toGamma(channel: number): number {
	return channel <= 0.0031308 ? 12.92 * channel : 1.055 * channel ** (1 / 2.4) - 0.055;
}

/** Splits `#RRGGBB` or `#RRGGBBAA` into channels (0 to 1) and the alpha digits. */
function parseHex(hex: string): { readonly rgb: readonly [number, number, number]; readonly alpha: string } {
	let digits = hex.slice(1);
	if (digits.length === 3 || digits.length === 4) {
		digits = [...digits].map(digit => digit + digit).join('');
	}
	const channel = (index: number) => parseInt(digits.slice(index, index + 2), 16) / 255;
	return { rgb: [channel(0), channel(2), channel(4)], alpha: digits.slice(6, 8).toUpperCase() };
}

function toOklch(rgb: readonly [number, number, number]): Oklch {
	const [r, g, b] = rgb.map(toLinear);
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
	const b2 = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
	return { lightness: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, chroma: Math.hypot(a, b2), hue: (Math.atan2(b2, a) * 180 / Math.PI + 360) % 360 };
}

function toLinearRgb(color: Oklch): number[] {
	const a = color.chroma * Math.cos(color.hue * Math.PI / 180);
	const b = color.chroma * Math.sin(color.hue * Math.PI / 180);
	const l = (color.lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (color.lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (color.lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	];
}

/** The colour as `#RRGGBB`, with its chroma reduced until it fits sRGB. */
function toHex(color: Oklch): string {
	let chroma = color.chroma;
	let rgb = toLinearRgb(color);
	for (let attempt = 0; attempt < 60 && !rgb.every(value => value >= -0.0005 && value <= 1.0005); attempt++) {
		chroma *= 0.95;
		rgb = toLinearRgb({ ...color, chroma });
	}
	const clamp = (value: number) => Math.min(1, Math.max(0, value));
	return '#' + rgb.map(value => Math.round(clamp(toGamma(clamp(value))) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function luminance(hex: string): number {
	const [r, g, b] = parseHex(hex).rgb.map(toLinear);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG 2 contrast ratio of two opaque colours. */
function contrast(first: string, second: string): number {
	const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
	return (lighter + 0.05) / (darker + 0.05);
}

/** A colour with transparency as it looks on an opaque background. */
function blend(hex: string, background: string): string {
	const top = parseHex(hex);
	const alpha = top.alpha ? parseInt(top.alpha, 16) / 255 : 1;
	const bottom = parseHex(background).rgb;
	return '#' + top.rgb.map((channel, index) => Math.round((channel * alpha + bottom[index] * (1 - alpha)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function isOpaque(hex: string | undefined): hex is string {
	return hex?.length === 7;
}

function readTheme(file: string): ThemeSource {
	const text = readFileSync(file, 'utf8')
		.replace(/(?<text>"(?:[^"\\]|\\.)*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_match, text: string | undefined) => text ?? '')
		.replace(/,(?<close>\s*[}\]])/g, '$<close>');
	return JSON.parse(text);
}

/** A theme with the themes it includes merged in. */
function flatten(file: string): FlatTheme {
	const theme = readTheme(file);
	const base: FlatTheme = theme.include ? flatten(resolve(dirname(file), theme.include)) : { colors: {}, tokenColors: [], semanticTokenColors: {} };
	return {
		colors: { ...base.colors, ...theme.colors },
		tokenColors: [...base.tokenColors, ...(theme.tokenColors ?? [])],
		semanticTokenColors: { ...base.semanticTokenColors, ...theme.semanticTokenColors },
	};
}

/** Moves an upstream colour into Cognify's palette: greys get the navy tint, blues become the accent. */
function remap(hex: string, key: string, kind: ThemeKind): string {
	if (!hex.startsWith('#')) {
		return hex;
	}
	const { rgb, alpha } = parseHex(hex);
	if (alpha === '00' || rgb.every(channel => channel === 1)) {
		return hex; // transparent, or the pure white of text on fills and of overlays
	}
	const color = toOklch(rgb);
	if (color.chroma < 0.03) {
		// The tint is strongest on dark surfaces and fades towards white.
		const base = kind === 'dark' ? NAVY.darkChroma : NAVY.lightChroma;
		const chroma = color.lightness < 0.45 ? base : base * (kind === 'dark' ? 0.75 : 1) * Math.max(0.15, 1 - (color.lightness - 0.45) * 1.2);
		return toHex({ lightness: color.lightness, chroma, hue: NAVY.hue }) + alpha;
	}
	if (color.hue >= 195 && color.hue <= 275) {
		const accent = AI_KEYS.test(key) ? VIOLET : CYAN;
		// An accent drawn as text or lines on dark surfaces is closer to the logo's brightness.
		const lightness = kind === 'dark' && color.lightness >= 0.58 ? color.lightness + 0.07 : color.lightness;
		return toHex({ lightness, chroma: Math.min(accent.chroma, color.chroma * (accent.chroma / 0.1)), hue: accent.hue }) + alpha;
	}
	return hex;
}

/** Changes the lightness of `hex` until its contrast with `against` reaches the ratio for text. */
function withContrast(hex: string, against: string, direction: 'darken' | 'lighten'): string {
	let color = toOklch(parseHex(hex).rgb);
	let result = hex;
	for (let attempt = 0; attempt < 80 && contrast(result, against) < TEXT_CONTRAST; attempt++) {
		color = { ...color, lightness: color.lightness + (direction === 'darken' ? -0.006 : 0.006) };
		result = toHex(color);
	}
	return result;
}

function build(kind: ThemeKind): { readonly text: string; readonly colors: Record<string, string>; readonly checks: readonly ContrastCheck[] } {
	const source = flatten(resolve(root, 'extensions/theme-defaults/themes', kind === 'dark' ? '2026-dark.json' : '2026-light.json'));
	const colors: Record<string, string> = {};
	for (const [key, value] of Object.entries(source.colors)) {
		colors[key] = remap(value, key, kind);
	}
	for (const key of ACCENT_KEYS[kind]) {
		if (colors[key] && colors['textLink.foreground']) {
			colors[key] = colors['textLink.foreground'];
		}
	}
	const readable = kind === 'dark' ? 'lighten' : 'darken';
	for (const [background, foreground] of TEXT_ON_FILL) {
		const text = colors[foreground] ?? '#FFFFFF';
		if (isOpaque(colors[background]) && isOpaque(text)) {
			colors[background] = withContrast(colors[background], text, luminance(text) > 0.5 ? 'darken' : 'lighten');
		}
	}
	for (const [foreground, background] of TEXT_ON_SURFACE) {
		if (isOpaque(colors[foreground]) && isOpaque(colors[background])) {
			colors[foreground] = withContrast(colors[foreground], colors[background], readable);
		}
	}
	const editorBackground = colors['editor.background'];
	// Selected text stays readable: the selection moves towards the background until editor text on it does.
	const selection = colors[SELECTION];
	if (selection?.length === 9) {
		let color = toOklch(parseHex(selection).rgb);
		for (let attempt = 0; attempt < 80 && contrast(colors['editor.foreground'], blend(colors[SELECTION], editorBackground)) < TEXT_CONTRAST; attempt++) {
			color = { ...color, lightness: color.lightness + (kind === 'dark' ? -0.006 : 0.006) };
			colors[SELECTION] = toHex(color) + selection.slice(7);
		}
	}
	const syntax = (value: string) => {
		const mapped = SYNTAX[kind][value.toUpperCase()] ?? remap(value, 'token', kind);
		return isOpaque(mapped) ? withContrast(mapped, editorBackground, readable) : mapped;
	};
	const tokenColors = source.tokenColors.map(rule => rule.settings.foreground ? { ...rule, settings: { ...rule.settings, foreground: syntax(rule.settings.foreground) } } : rule);
	const semanticTokenColors = Object.fromEntries(Object.entries(source.semanticTokenColors).map(([selector, value]) => [selector, syntax(value)]));

	const checks: ContrastCheck[] = [];
	const check = (foreground: string, background: string, foregroundColor: string | undefined, backgroundColor: string | undefined) => {
		if (isOpaque(foregroundColor) && isOpaque(backgroundColor)) {
			checks.push({ foreground, background, ratio: contrast(foregroundColor, backgroundColor) });
		}
	};
	for (const [background, foreground] of TEXT_ON_FILL) {
		check(foreground, background, colors[foreground] ?? '#FFFFFF', colors[background]);
	}
	for (const [foreground, background] of TEXT_ON_SURFACE) {
		check(foreground, background, colors[foreground], colors[background]);
	}
	if (colors[SELECTION]) {
		checks.push({ foreground: 'editor.foreground', background: SELECTION, ratio: contrast(colors['editor.foreground'], blend(colors[SELECTION], editorBackground)) });
	}
	for (const color of new Set(tokenColors.map(rule => rule.settings.foreground))) {
		check(`syntax ${color}`, 'editor.background', color, editorBackground);
	}
	const theme = {
		$schema: 'vscode://schemas/color-theme',
		name: kind === 'dark' ? 'Cognify Dark' : 'Cognify Light',
		type: kind,
		colors,
		tokenColors,
		semanticHighlighting: true,
		semanticTokenColors,
	};
	return { text: JSON.stringify(theme, undefined, '\t') + '\n', colors, checks };
}

const TOKEN_ROWS: readonly (readonly [label: string, key: string])[] = [
	['Editor background', 'editor.background'], ['Side bar, panel, title bar and status bar', 'sideBar.background'],
	['Menus, widgets and notifications', 'editorWidget.background'], ['Inputs', 'input.background'], ['Borders', 'sideBar.border'],
	['Text', 'foreground'], ['Editor text', 'editor.foreground'], ['Secondary text', 'descriptionForeground'],
	['Accent fill (buttons)', 'button.background'], ['Badges', 'badge.background'], ['Links', 'textLink.foreground'],
	['Focus outline', 'focusBorder'], ['Selection', 'editor.selectionBackground'], ['Current line', 'editor.lineHighlightBackground'],
	['Active tab marker', 'tab.activeBorderTop'], ['AI accent (chat working border)', 'chat.inputWorkingBorderColor1'], ['AI accent (agents badge)', 'agentsBadge.background'],
	['Error text', 'errorForeground'], ['Warning', 'list.warningForeground'], ['Added', 'gitDecoration.addedResourceForeground'],
];

const themes = { dark: build('dark'), light: build('light') };
const mode = process.argv[2];
if (mode === '--tokens') {
	console.log('| Role | Colour key | Dark | Light |\n|---|---|---|---|');
	for (const [label, key] of TOKEN_ROWS) {
		console.log(`| ${label} | \`${key}\` | \`${themes.dark.colors[key]}\` | \`${themes.light.colors[key]}\` |`);
	}
}
for (const kind of ['dark', 'light'] as const) {
	const { text, checks } = themes[kind];
	const file = resolve(root, 'extensions/theme-cognify/themes', `cognify-${kind}.json`);
	if (mode === '--write') {
		writeFileSync(file, text);
		console.log(`WROTE ${file}`);
	} else if (mode !== '--tokens') {
		let committed = '';
		try {
			committed = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
		} catch {
			// reported below
		}
		if (committed === text) {
			console.log(`PASS  cognify-${kind}.json matches upstream's 2026 theme and the Cognify palette`);
		} else {
			console.error(`FAIL  cognify-${kind}.json is out of date: run node scripts/cognify/cognify-themes.mts --write`);
			process.exitCode = 1;
		}
	}
	const failed = checks.filter(entry => entry.ratio < TEXT_CONTRAST);
	const lowest = checks.reduce((worst, entry) => entry.ratio < worst.ratio ? entry : worst);
	for (const entry of failed) {
		console.error(`FAIL  ${kind}: ${entry.foreground} on ${entry.background} is ${entry.ratio.toFixed(2)}:1, below ${TEXT_CONTRAST}:1`);
		process.exitCode = 1;
	}
	if (!failed.length && mode !== '--tokens') {
		console.log(`PASS  ${kind}: ${checks.length} text pairs reach ${TEXT_CONTRAST}:1 (lowest ${lowest.ratio.toFixed(2)}:1, ${lowest.foreground} on ${lowest.background})`);
	}
}
