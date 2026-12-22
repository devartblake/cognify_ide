/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

// The Cognify start page (Sprint 7, S7-07): New Project, Open Folder, Run Project, Ask Cognify,
// recent projects and the guides. It takes the place of upstream's Welcome page as the editor a
// window with nothing open starts with (`workbench.startupEditor` defaults to `none`).

import { randomBytes } from 'node:crypto';
import { basename, dirname } from 'node:path';
import * as vscode from 'vscode';
import { readProjectFile } from './environments/managedLocal';
import { DEFAULT_APPEARANCE, gradient, validAppearance, parseStartPageMessage, renderStartPage, type StartPageAction, type StartPageItem, type StartPageStrings } from './startPageView';

const VIEW_TYPE = 'cognify.startPage';
const WALKTHROUGH_ID = 'vscode.cognify-ai#cognify.gettingStarted';
const SHOW_ON_STARTUP = 'showOnStartup';
const MAX_RECENT = 6;

/** What upstream's `_workbench.getRecentlyOpened` returns, as far as the page uses it. */
interface RecentlyOpened {
	readonly workspaces?: readonly { readonly folderUri?: vscode.Uri }[];
}

const COMMANDS: Readonly<Record<StartPageAction, readonly [command: string, ...args: (string | boolean)[]]>> = {
	newProject: ['cognify.newProject'],
	openFolder: ['vscode.openFolder'],
	runProject: ['cognify.project.run'],
	askCognify: ['cognify.ai.openNativeAssistant'],
	tour: ['workbench.action.openWalkthrough', WALKTHROUGH_ID, false],
	checkAiSetup: ['cognify.ai.checkSetup'],
	checkEnvironment: ['cognify.environment.check'],
};

function strings(): StartPageStrings {
	return {
		productName: vscode.env.appName,
		tagline: vscode.l10n.t('Build, run and understand your project, with help when you want it.'),
		start: vscode.l10n.t('Start'),
		recent: vscode.l10n.t('Recent'),
		noRecent: vscode.l10n.t('Folders you open appear here.'),
		guides: vscode.l10n.t('Guides'),
		background: vscode.l10n.t('Background'),
		solid: vscode.l10n.t('Solid'),
		showOnStartup: vscode.l10n.t('Show this page on startup'),
		runUnavailable: vscode.l10n.t('Open or create a Cognify project first.'),
		actions: {
			newProject: { title: vscode.l10n.t('New Project'), detail: vscode.l10n.t('Start from a FastAPI, Next.js, ASP.NET Core or Flutter template.') },
			openFolder: { title: vscode.l10n.t('Open Folder'), detail: vscode.l10n.t('Work on a project that is already on this computer.') },
			runProject: { title: vscode.l10n.t('Run Project'), detail: vscode.l10n.t('Start the app and see it beside the code.') },
			askCognify: { title: vscode.l10n.t('Ask Cognify'), detail: vscode.l10n.t('Open the Cognify AI assistant to chat or plan a change.') },
			tour: { title: vscode.l10n.t('Take the Tour'), detail: vscode.l10n.t('Five steps from a new project to a running app.') },
			checkAiSetup: { title: vscode.l10n.t('Check AI Setup'), detail: vscode.l10n.t('See which AI models Cognify can use.') },
			checkEnvironment: { title: vscode.l10n.t('Check Environment'), detail: vscode.l10n.t('See which runtimes and tools are installed.') },
		},
	};
}

/** The folders opened most recently, without the ones open in this window. */
async function recentFolders(): Promise<vscode.Uri[]> {
	let recent: RecentlyOpened | undefined;
	try {
		recent = await vscode.commands.executeCommand<RecentlyOpened>('_workbench.getRecentlyOpened');
	} catch {
		// An internal command: without it the page shows no recent folders.
	}
	const open = new Set((vscode.workspace.workspaceFolders ?? []).map(folder => folder.uri.toString()));
	return (recent?.workspaces ?? [])
		.map(entry => entry.folderUri)
		.filter((uri): uri is vscode.Uri => uri?.scheme === 'file' && !open.has(uri.toString()))
		.slice(0, MAX_RECENT);
}

async function hasProject(): Promise<boolean> {
	if (!vscode.workspace.isTrusted) {
		return false;
	}
	const folders = (vscode.workspace.workspaceFolders ?? []).filter(folder => folder.uri.scheme === 'file');
	return (await Promise.all(folders.map(folder => readProjectFile(folder.uri.fsPath)))).some(project => !!project);
}

class StartPage implements vscode.Disposable {
	private panel: vscode.WebviewPanel | undefined;
	private recent: vscode.Uri[] = [];
	private readonly panelListeners: vscode.Disposable[] = [];

	private readonly extensionUri: vscode.Uri;
	private readonly wallpapers: vscode.Uri;
	private saving = false;

	constructor(private readonly context: vscode.ExtensionContext) {
		this.extensionUri = context.extensionUri;
		this.wallpapers = vscode.Uri.joinPath(context.globalStorageUri, 'wallpapers');
	}

	private appearance() {
		const value = this.context.globalState.get('appearance');
		return validAppearance(value) ? value : DEFAULT_APPEARANCE;
	}

	private images() {
		const preset = (name: string) => vscode.Uri.joinPath(this.extensionUri, 'media', 'wallpapers', name + '.webp');
		const custom = this.context.globalState.get<string>('customWallpaper');
		return {
			aurora: preset('aurora'), neural: preset('neural'), glass: preset('glass'),
			custom: custom && /^[0-9a-f]{32}\.jpg$/.test(custom) ? vscode.Uri.joinPath(this.wallpapers, custom) : undefined
		};
	}

	private revision = 0;

	async refreshWallpaper(): Promise<void> {
		const revision = ++this.revision;
		const value = this.appearance();
		const mode = vscode.workspace.getConfiguration('cognify.startPage').get<string>('background', 'aurora');
		let background = '';
		if (value.workspace && value.intensity > 0) {
			if (mode === 'mix') {
				background = gradient(value);
			} else if (mode === 'aurora' || mode === 'neural' || mode === 'glass' || mode === 'custom') {
				const uri = this.images()[mode];
				if (uri) {
					try {
						const bytes = await vscode.workspace.fs.readFile(uri);
						background = 'data:image/' + (mode === 'custom' ? 'jpeg' : 'webp') + ';base64,' + Buffer.from(bytes).toString('base64');
					} catch {
						// Missing local wallpaper falls back to the base theme.
					}
				}
			}
		}
		if (revision === this.revision) {
			await vscode.commands.executeCommand('_cognify.setWallpaper', background, value.intensity);
		}
	}

	/** Opens the page, or reveals it when it is already open. */
	async show(): Promise<void> {
		if (this.panel) {
			this.panel.reveal();
			return;
		}
		const media = vscode.Uri.joinPath(this.extensionUri, 'media');
		const panel = vscode.window.createWebviewPanel(VIEW_TYPE, vscode.l10n.t('Start'), vscode.ViewColumn.Active, { enableScripts: true, localResourceRoots: [media, this.wallpapers] });
		panel.iconPath = vscode.Uri.joinPath(media, 'cognify-icon.svg');
		this.panel = panel;
		this.panelListeners.push(
			panel.onDidDispose(() => this.closed()),
			panel.webview.onDidReceiveMessage(message => this.handle(message)),
			panel.onDidChangeViewState(() => panel.visible ? this.render() : undefined),
		);
		await this.render();
	}

	/** Draws the page again, so it follows the open folder and the recent list. */
	async render(): Promise<void> {
		const panel = this.panel;
		if (!panel) {
			return;
		}
		const [recent, project] = await Promise.all([recentFolders(), hasProject()]);
		if (this.panel !== panel) {
			return;
		}
		this.recent = recent;
		panel.webview.html = renderStartPage({
			strings: strings(),
			appearance: this.appearance(),
			localImport: this.wallpapers.scheme === 'file' && !vscode.env.remoteName,
			images: Object.fromEntries(Object.entries(this.images()).map(([key, uri]) => [key, uri && panel.webview.asWebviewUri(uri).toString()])),
			background: vscode.workspace.getConfiguration('cognify.startPage').get<string>('background', 'aurora'),
			hasProject: project,
			recent: recent.map((uri): StartPageItem => ({ title: basename(uri.fsPath), detail: dirname(uri.fsPath) })),
			showOnStartup: vscode.workspace.getConfiguration('cognify.startPage').get<boolean>(SHOW_ON_STARTUP, true),
			iconUri: panel.webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'media', 'cognify-icon.svg')).toString(),
			cspSource: panel.webview.cspSource,
			nonce: randomBytes(16).toString('hex'),
		});
	}

	private async handle(raw: unknown): Promise<void> {
		const message = parseStartPageMessage(raw, this.recent.length);
		if (message?.type === 'apply' && !this.saving) {
			this.saving = true;
			try {
				const old = this.images().custom;
				if (message.image) {
					if (this.wallpapers.scheme !== 'file' || vscode.env.remoteName) {
						void vscode.window.showWarningMessage(vscode.l10n.t('Import wallpapers in a local Cognify window.'));
						return;
					}
					const name = randomBytes(16).toString('hex') + '.jpg';
					await vscode.workspace.fs.createDirectory(this.wallpapers);
					await vscode.workspace.fs.writeFile(vscode.Uri.joinPath(this.wallpapers, name), Buffer.from(message.image.split(',')[1], 'base64'));
					await this.context.globalState.update('customWallpaper', name);
					if (old) {
						await vscode.workspace.fs.delete(old).then(undefined, () => undefined);
					}
				}
				await this.context.globalState.update('appearance', message.value);
				await vscode.workspace.getConfiguration('cognify.startPage').update('background', message.background, vscode.ConfigurationTarget.Global);
				await this.refreshWallpaper();
				await this.render();
			} catch {
				void vscode.window.showErrorMessage(vscode.l10n.t('Could not save the wallpaper. Check your profile storage and try again.'));
			} finally {
				this.saving = false;
			}
		} else if (message?.type === 'action') {
			const [command, ...args] = COMMANDS[message.id];
			await vscode.commands.executeCommand(command, ...args);
		} else if (message?.type === 'recent') {
			await vscode.commands.executeCommand('vscode.openFolder', this.recent[message.index]);
		} else if (message?.type === 'background') {
			await vscode.workspace.getConfiguration('cognify.startPage').update('background', message.value, vscode.ConfigurationTarget.Global);
		} else if (message?.type === 'showOnStartup') {
			await vscode.workspace.getConfiguration('cognify.startPage').update(SHOW_ON_STARTUP, message.value, vscode.ConfigurationTarget.Global);
		}
	}

	private closed(): void {
		this.panel = undefined;
		vscode.Disposable.from(...this.panelListeners.splice(0)).dispose();
	}

	dispose(): void {
		this.panel?.dispose();
		this.closed();
	}
}

export interface StartPageRegistration extends vscode.Disposable {
	/**
	 * Opens the page when the window starts with no editor open, unless the setting turns it off.
	 * @param evenWithEditors opens it beside the editors that are open.
	 */
	showAtStartup(evenWithEditors?: boolean): Promise<'opened' | 'disabled' | 'editorsOpen'>;
}

export function registerStartPage(context: vscode.ExtensionContext): StartPageRegistration {
	const page = new StartPage(context);
	void page.refreshWallpaper().catch(() => undefined);
	const registrations = vscode.Disposable.from(
		page,
		vscode.commands.registerCommand('cognify.startPage', () => page.show()),
		vscode.workspace.onDidChangeConfiguration(event => {
			if (event.affectsConfiguration('cognify.startPage.background')) {
				void page.refreshWallpaper().catch(() => undefined);
				void page.render();
			}
		}),
		vscode.workspace.onDidChangeWorkspaceFolders(() => page.render()),
		vscode.workspace.onDidGrantWorkspaceTrust(() => page.render()),
	);
	return {
		showAtStartup: async evenWithEditors => {
			if (!vscode.workspace.getConfiguration('cognify.startPage').get<boolean>(SHOW_ON_STARTUP, true)) {
				return 'disabled';
			}
			if (!evenWithEditors && vscode.window.tabGroups.all.some(group => group.tabs.length > 0)) {
				return 'editorsOpen';
			}
			await page.show();
			return 'opened';
		},
		dispose: () => registrations.dispose(),
	};
}
