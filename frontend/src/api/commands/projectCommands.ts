import { DEFAULT_USER_ID } from '../constants';
import { executeCommand, type PollExecutionOptions } from './commandClient';

export const projectCommands = {
    create: (
        workspaceId: string,
        title: string,
        userId: string = DEFAULT_USER_ID,
        options?: PollExecutionOptions
    ) => executeCommand('create.project', { workspaceId, userId, title }, options),

    update: (id: string, workspaceId: string, title: string, options?: PollExecutionOptions) =>
        executeCommand('update.project', { id, workspaceId, title }, options),

    changeOwner: (id: string, userId: string, options?: PollExecutionOptions) =>
        executeCommand('change.project.owner', { id, userId }, options),

    changeWorkspace: (id: string, workspaceId: string, options?: PollExecutionOptions) =>
        executeCommand('change.project.workspace', { id, workspaceId }, options),

    delete: (id: string, options?: PollExecutionOptions) =>
        executeCommand('delete.project', { id }, options),
};