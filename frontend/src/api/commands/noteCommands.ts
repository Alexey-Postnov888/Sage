import { DEFAULT_USER_ID } from '../constants';
import { dispatchCommand, executeCommand, type PollExecutionOptions } from './commandClient';

export const noteCommands = {
    create: (
        projectId: string,
        folderId: string | null,
        title: string,
        text: string,
        userId: string = DEFAULT_USER_ID,
        options?: PollExecutionOptions
    ) => executeCommand('create.note', { projectId, folderId, userId, title, text }, options),

    update: (
        id: string,
        projectId: string,
        folderId: string | null,
        title: string,
        text: string,
        options?: PollExecutionOptions
    ) => executeCommand('update.note', { id, projectId, folderId, title, text }, options),

    // Отправка без ожидания пуллинга — для мгновенного сохранения при F5 / закрытии вкладки
    updateKeepalive: (
        id: string,
        projectId: string,
        folderId: string | null,
        title: string,
        text: string
    ) =>
        dispatchCommand(
            'update.note',
            { id, projectId, folderId, title, text },
            { keepalive: true }
        ),

    changeOwner: (id: string, userId: string, options?: PollExecutionOptions) =>
        executeCommand('change.note.owner', { id, userId }, options),

    delete: (id: string, options?: PollExecutionOptions) =>
        executeCommand('delete.note', { id }, options),
};