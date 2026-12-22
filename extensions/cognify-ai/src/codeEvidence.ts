/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

/** Pure, bounded repository evidence search. Uses no Copilot code index. */
export interface SourceHit {
	readonly path: string;
	readonly line: number;
	readonly preview: string;
}
export interface SearchPort {
	findFiles(): Promise<readonly string[]>;
	readFile(path: string): Promise<string>;
}
export interface SearchLimit {
	readonly maxFiles?: number;
	readonly maxBytesPerFile?: number;
	readonly maxHits?: number;
}

/** Paths excluded from code-content retrieval regardless of user settings. */
export function isSensitiveSearchPath(path: string): boolean {
	const p = path.replace(/\\/g, '/').toLowerCase();
	const parts = p.split('/');
	if (parts.some(part => ['.git', 'node_modules', '.venv', 'vendor', 'dist', 'build', '.next'].includes(part))) { return true; }
	const file = parts[parts.length - 1];
	if (file === '.env' || file.startsWith('.env.') || file.endsWith('.pem') || file.endsWith('.key') || file === 'id_rsa' || file === 'id_ed25519') { return true; }
	if (p.includes('..') || p.startsWith('/')) { return true; }
	return false;
}

/** No indexing or file reads in untrusted workspaces. */
export async function searchCodeEvidence(port: SearchPort, query: string, signal: AbortSignal, limits: SearchLimit = {}): Promise<readonly SourceHit[]> {
	const term = query.trim();
	if (!term || term.length > 160 || /[\r\n\x00]/.test(term)) { return []; }
	const maxFiles = Math.max(1, Math.min(limits.maxFiles ?? 100, 200));
	const maxBytes = Math.max(128, Math.min(limits.maxBytesPerFile ?? 128_000, 250_000));
	const maxHits = Math.max(1, Math.min(limits.maxHits ?? 20, 50));
	const results: SourceHit[] = [];
	let count = 0;
	for (const file of await port.findFiles()) {
		if (signal.aborted || results.length >= maxHits || count >= maxFiles) { break; }
		if (isSensitiveSearchPath(file)) { continue; }
		count++;
		const contents = await port.readFile(file).catch(() => '');
		if (contents.length > maxBytes || contents.includes('\x00')) { continue; }
		for (const [index, line] of contents.split(/\r?\n/).entries()) {
			if (signal.aborted) { break; }
			if (line.toLowerCase().includes(term.toLowerCase())) {
				results.push({ path: file, line: index + 1, preview: line.trim().slice(0, 300) });
				if (results.length >= maxHits) { break; }
			}
		}
	}
	return results;
}
