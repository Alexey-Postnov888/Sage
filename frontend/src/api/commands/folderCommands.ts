import { DEFAULT_USER_ID } from '../constants';
import { executeCommand, type PollExecutionOptions } from './commandClient';

export const folderCommands = {
    create: (
        projectId: string,
        parentId: string | null,
        title: string,
        userId: string = DEFAULT_USER_ID,
        options?: PollExecutionOptions
    ) => executeCommand('create.folder', { projectId, parentId, userId, title }, options),

    update: (
        id: string,
        projectId: string,
        parentId: string | null,
        title: string,
        options?: PollExecutionOptions
    ) => executeCommand('update.folder', { id, projectId, parentId, title }, options),

    changeOwner: (id: string, userId: string, options?: PollExecutionOptions) =>
        executeCommand('change.folder.owner', { id, userId }, options),

    delete: (id: string, options?: PollExecutionOptions) =>
        executeCommand('delete.folder', { id }, options),
};