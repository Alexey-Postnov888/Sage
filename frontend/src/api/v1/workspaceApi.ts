import { request } from '../request';
import type { WorkspaceDto } from '../commands/commandTypes';
import {DEFAULT_USER_ID} from "../constants.ts";

const WORKSPACES_BASE_URL = '/api/v1/workspaces';

export const workspaceApi = {
    getAll: (userId: string = DEFAULT_USER_ID): Promise<WorkspaceDto[]> =>
        request<WorkspaceDto[]>(`${WORKSPACES_BASE_URL}/?userId=${encodeURIComponent(userId)}`, { method: 'GET' }),

    getById: (workspaceId: string): Promise<WorkspaceDto> =>
        request<WorkspaceDto>(`${WORKSPACES_BASE_URL}/${workspaceId}`, { method: 'GET' }),
};