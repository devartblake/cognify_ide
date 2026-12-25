/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import type * as vscode from 'vscode';

/** The part of Cognify's log channel that its components write to. Lines are metadata only: no prompts, code or responses. */
export type RoleLog = Pick<vscode.LogOutputChannel, 'info' | 'warn'>;
