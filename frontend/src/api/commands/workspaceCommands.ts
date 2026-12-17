import { DEFAULT_USER_ID } from '../constants';
import { executeCommand, type PollExecutionOptions } from './commandClient';

export const workspaceCommands = {
    create: (title: string, userId: string = DEFAULT_USER_ID, options?: PollExecutionOptions) =>
        executeCommand('create.workspace', { title, userId }, options),

    update: (id: string, title: string, options?: PollExecutionOptions) =>
        executeCommand('update.workspace', { id, title }, options),

    changeOwner: (id: string, userId: string, options?: PollExecutionOptions) =>
        executeCommand('change.workspace.owner', { id, userId }, options),

    delete: (id: string, options?: PollExecutionOptions) =>
        executeCommand('delete.workspace', { id }, options),
};