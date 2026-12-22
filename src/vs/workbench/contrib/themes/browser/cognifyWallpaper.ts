/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { CommandsRegistry } from '../../../../platform/commands/common/commands.js';
import { ILayoutService } from '../../../../platform/layout/browser/layoutService.js';
import { isHighContrast } from '../../../../platform/theme/common/theme.js';
import { IThemeService } from '../../../../platform/theme/common/themeService.js';
import { DisposableStore, toDisposable } from '../../../../base/common/lifecycle.js';

const current = new DisposableStore();

CommandsRegistry.registerCommand('_cognify.setWallpaper', (accessor, source: unknown, intensity: unknown) => {
	if (typeof source !== 'string' || typeof intensity !== 'number' || !Number.isFinite(intensity) || source.length > 6000000) {
		return;
	}
	current.clear();
	if (!source || intensity <= 0) {
		return;
	}
	const container = accessor.get(ILayoutService).mainContainer;
	const themes = accessor.get(IThemeService);
	const layer = container.ownerDocument.createElement('div');
	layer.className = 'cognify-wallpaper';
	layer.setAttribute('aria-hidden', 'true');
	if (/^data:image\/(jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(source)) {
		layer.style.backgroundImage = 'url("' + source + '")';
	} else if (source.length < 512 && /^(linear|radial)-gradient\(/.test(source) &&
		/^[a-z0-9#(),% .-]+$/i.test(source) && !/url|image|var|attr|element|paint|cross-fade/i.test(source)) {
		layer.style.backgroundImage = source;
	} else {
		return;
	}
	// Keep hit testing, drag targets and keyboard focus on the original workbench.
	layer.style.position = 'absolute';
	layer.style.inset = '0';
	layer.style.pointerEvents = 'none';
	layer.style.backgroundSize = 'cover';
	layer.style.backgroundPosition = 'center';
	layer.style.opacity = String(Math.min(intensity, 100) * 0.001);
	layer.style.zIndex = '20';
	const forced = container.ownerDocument.defaultView!.matchMedia('(forced-colors: active)');
	const update = () => {
		layer.hidden = forced.matches || isHighContrast(themes.getColorTheme().type);
	};
	current.add(themes.onDidColorThemeChange(update));
	forced.addEventListener('change', update);
	current.add(toDisposable(() => {
		forced.removeEventListener('change', update);
		layer.remove();
	}));
	update();
	container.appendChild(layer);
});
