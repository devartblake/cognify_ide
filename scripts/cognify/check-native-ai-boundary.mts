/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const source = join(root, 'extensions/cognify-ai/src');
const pkg = JSON.parse(readFileSync(join(root, 'extensions/cognify-ai/package.json'), 'utf8'));
let failures = 0;
function assert(ok, message) {
	if (!ok) { console.error('FAIL:', message); failures++; }
}

const commands = new Set((pkg.contributes?.commands ?? []).map(command => command.command));
const providers = join(source, 'providers');
if (existsSync(providers)) {
	const files = readdirSync(providers).filter(file => file.endsWith('.ts') && !file.endsWith('.test.ts'));
	assert(files.includes('contracts.ts'), 'direct provider modules need a contracts.ts');
	for (const file of files) {
		const text = readFileSync(join(providers, file), 'utf8');
		// Strip documentation comments before checking for actual forbidden dependencies.
		const executable = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s+\/\/[^\r\n]*/g, '');
		assert(!/from\s+['"](?:vscode|@vscode\/)/.test(executable), file + ' must not depend on VS Code LM or extension APIs');
		assert(!/copilot_searchCodebase|copilot_findTextInFiles|vscode\.lm/.test(executable), file + ' must not depend on Copilot routing or VS Code LM');
	}
	if (files.includes('credentials.ts')) {
		assert(commands.has('cognify.ai.configureDirectProvider'), 'DirectProvider setup command must be contributed');
		assert(commands.has('cognify.ai.revokeDirectProvider'), 'DirectProvider revoke command must be contributed');
	}
}
if (existsSync(join(source, 'nativeAssistant.ts'))) {
	assert(commands.has('cognify.ai.openNativeAssistant'), 'native AI launch command must be contributed');
	const text = readFileSync(join(source, 'nativeAssistantProtocol.ts'), 'utf8');
	assert(/default-src 'none'/.test(text), 'native assistant webview requires a restrictive CSP');
	assert(!/innerHTML\s*=/.test(text), 'native assistant must never render generated HTML unsanitized');
	const nativeSource = readFileSync(join(source, 'nativeAssistant.ts'), 'utf8');
	assert(/DirectAssistantService/.test(nativeSource), 'native assistant must invoke Cognify direct application service');
	assert(!/this\.router\.route|vscode\.LanguageModelChatMessage|new CognifyRouter/.test(nativeSource), 'native assistant must not depend on legacy VS Code LM routing');
}
if (failures) { process.exitCode = 1; }
else { console.log('Native AI boundary checks passed (missing future modules are not certified).'); }
