import { DEFAULT_USER_ID } from '../constants';
import { executeCommand, type PollExecutionOptions } from './commandClient';

export const graphCommands = {
    getByProject: (projectId: string, options?: PollExecutionOptions) =>
        executeCommand('graph.links.get', { projectId }, options),

    setForNote: (
        projectId: string,
        sourceNoteId: string,
        targetNoteIds: string[],
        userId: string = DEFAULT_USER_ID,
        options?: PollExecutionOptions
    ) =>
        executeCommand(
            'graph.links.set',
            { projectId, sourceNoteId, targetNoteIds, userId },
            options
        ),

    create: (
        projectId: string,
        sourceNoteId: string,
        targetNoteId: string,
        label: string | null = null,
        userId: string = DEFAULT_USER_ID,
        options?: PollExecutionOptions
    ) =>
        executeCommand(
            'graph.link.create',
            { projectId, sourceNoteId, targetNoteId, userId, label },
            options
        ),

    delete: (
        projectId: string,
        sourceNoteId: string,
        targetNoteId: string,
        options?: PollExecutionOptions
    ) =>
        executeCommand(
            'graph.link.delete',
            { projectId, sourceNoteId, targetNoteId },
            options
        ),

    cleanupForNote: (noteId: string, options?: PollExecutionOptions) =>
        executeCommand('graph.note.cleanup', { noteId }, options),
};