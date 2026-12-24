/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { DIRECT_ASSISTANT_MODES, type DirectAssistantMode } from './directAssistantService.ts';

/** Validated messages are the only input the webview may send to its host. */
export type NativeAssistantMode = DirectAssistantMode | 'edit' | 'agent';
export type NativeAssistantMessage =
	| { readonly type: 'submit'; readonly mode: DirectAssistantMode; readonly prompt: string }
	| { readonly type: 'cancel' }
	| { readonly type: 'checkSetup' }
	| { readonly type: 'changeProvider' };

export const MAX_PROMPT_CHARS = 24_000;
export function parseNativeAssistantMessage(value: unknown): NativeAssistantMessage | undefined {
	if (!value || typeof value !== 'object') {
		return;
	}
	const obj = value as Record<string, unknown>;
	if (obj.type === 'cancel' || obj.type === 'checkSetup' || obj.type === 'changeProvider') {
		return { type: obj.type };
	}
	const mode = DIRECT_ASSISTANT_MODES.find(candidate => candidate === obj.mode);
	if (obj.type === 'submit' && mode &&
		typeof obj.prompt === 'string' && obj.prompt.trim().length > 0 &&
		obj.prompt.length <= MAX_PROMPT_CHARS) {
		return { type: 'submit', mode, prompt: obj.prompt };
	}
	return;
}

export function renderNativeAssistantHtml(nonce: string, cspSource: string): string {
	// Content is rendered through textContent only, never innerHTML or command URIs.
	return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${cspSource}; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Cognify AI</title>
<style nonce="${nonce}">
body{margin:0;padding:20px;max-width:900px;font-family:var(--vscode-font-family);color:var(--vscode-foreground);background:var(--vscode-editor-background)}
h1{font-size:18px;margin-top:0}p{line-height:1.5}
label{display:block;margin:12px 0 5px}
textarea{box-sizing:border-box;width:100%;min-height:110px;background:var(--vscode-input-background);color:var(--vscode-input-foreground);border:1px solid var(--vscode-input-border);padding:10px;resize:vertical;font:inherit}
button,select{font:inherit;padding:6px 12px;color:var(--vscode-button-foreground);background:var(--vscode-button-background);border:1px solid var(--vscode-contrastBorder,transparent)}
button:focus-visible,textarea:focus-visible,select:focus-visible{outline:2px solid var(--vscode-focusBorder)}
button:disabled{opacity:.55;cursor:not-allowed}
#selection{font-size:12px;color:var(--vscode-descriptionForeground);margin:8px 0 12px}
.controls{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
#output{white-space:pre-wrap;overflow-wrap:anywhere;border:1px solid var(--vscode-panel-border);border-radius:6px;min-height:100px;padding:12px;line-height:1.5}
.hint{font-size:12px;color:var(--vscode-descriptionForeground)}
</style></head><body>
<h1>Cognify AI</h1>
<p class="hint">Cognify's own assistant, in preview. Chat answers questions and Plan writes a step-by-step plan. Explain, Guide Me, Fix and Review are Cognify's roles: paste the code or the error you mean. None of them changes your files; Fix proposes a change for you to apply. Edit and Agent are not available yet. Choose a direct provider and model on your first request. No Copilot sign-in required.</p>
<label for="mode">Mode</label>
<select id="mode" aria-label="Assistant mode">
<option value="chat">Chat</option><option value="plan">Plan</option>
<option value="explain">Explain</option><option value="guide">Guide Me</option><option value="fix">Fix (proposes a change)</option><option value="review">Review</option>
<option value="edit" disabled>Edit — not yet available</option><option value="agent" disabled>Agent — not yet available</option>
</select>
<p id="selection" aria-live="polite">No provider or model selected. Your first request asks you to choose one.</p>
<label for="prompt">Ask Cognify</label>
<textarea id="prompt" maxlength="${MAX_PROMPT_CHARS}" placeholder="Ask about your project or plan a change"></textarea>
<p class="hint">Press Ctrl+Enter to send. Nothing is sent until you choose a provider and model; this view never edits files or runs tools.</p>
<div class="controls"><button id="send">Send</button><button id="cancel" disabled>Cancel</button><button id="setup">Configure Provider</button><button id="changeProvider">Change Model</button></div>
<p id="status" role="status" aria-live="polite"></p>
<section aria-label="Assistant response"><div id="output" role="log" aria-live="polite" aria-relevant="additions text"></div></section>
<script nonce="${nonce}">
(function(){
 const api=acquireVsCodeApi();
 const mode=document.getElementById('mode'), prompt=document.getElementById('prompt'),
 output=document.getElementById('output'),status=document.getElementById('status'),
 send=document.getElementById('send'),cancel=document.getElementById('cancel'), selection=document.getElementById('selection');
 let busy=false;
 function setBusy(on){busy=on;send.disabled=on;cancel.disabled=!on;mode.disabled=on;prompt.disabled=on}
 send.addEventListener('click',()=>{
  if(busy||!prompt.value.trim())return;
  output.textContent='';status.textContent='Routing request…';setBusy(true);
  api.postMessage({type:'submit',mode:mode.value,prompt:prompt.value});
 });
 prompt.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();send.click();}});
 cancel.addEventListener('click',()=>api.postMessage({type:'cancel'}));
 document.getElementById('setup').addEventListener('click',()=>api.postMessage({type:'checkSetup'}));
 document.getElementById('changeProvider').addEventListener('click',()=>api.postMessage({type:'changeProvider'}));
 window.addEventListener('message',event=>{
  const msg=event.data;
  if(!msg||typeof msg!=='object')return;
  if(msg.type==='delta'&&typeof msg.text==='string')output.textContent+=msg.text;
  if(msg.type==='status'&&typeof msg.text==='string')status.textContent=msg.text;
  if(msg.type==='selection'&&typeof msg.providerId==='string'&&typeof msg.modelId==='string')selection.textContent='Provider: '+msg.providerId+' | Model: '+msg.modelId;
  if(msg.type==='selectionCleared')selection.textContent='No provider or model selected. Your next request asks you to choose one.';
  if(msg.type==='done')setBusy(false);
 });
})();
</script></body></html>`;
}
