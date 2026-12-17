import { request } from '../request';
import type { WorkspaceDto } from '../commands/commandTypes';

const WORKSPACES_BASE_URL = '/api/v1/workspaces';

export const workspaceApi = {
    getAll: (): Promise<WorkspaceDto[]> =>
        request<WorkspaceDto[]>(`${WORKSPACES_BASE_URL}/`, { method: 'GET' }),

    getById: (workspaceId: string): Promise<WorkspaceDto> =>
        request<WorkspaceDto>(`${WORKSPACES_BASE_URL}/${workspaceId}`, { method: 'GET' }),
};