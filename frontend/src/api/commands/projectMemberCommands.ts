import { executeCommand, type PollExecutionOptions } from './commandClient';

export const projectMemberCommands = {
    create: (projectId: string, memberId: string, role: string, options?: PollExecutionOptions) =>
        executeCommand('create.project.member', { projectId, memberId, role }, options),

    update: (projectId: string, memberId: string, role: string, options?: PollExecutionOptions) =>
        executeCommand('update.project.member', { projectId, memberId, role }, options),

    delete: (projectId: string, memberId: string, options?: PollExecutionOptions) =>
        executeCommand('delete.project.member', { projectId, memberId }, options),
};