import { request } from '../request';
import type { ProjectMemberDto } from '../commands/commandTypes';

export const projectMemberApi = {
    getAll: (projectId: string): Promise<ProjectMemberDto[]> =>
        request<ProjectMemberDto[]>(`/api/v1/projects/${projectId}/members/`, {
            method: 'GET',
        }),

    getById: (projectId: string, memberId: string): Promise<ProjectMemberDto> =>
        request<ProjectMemberDto>(
            `/api/v1/projects/${projectId}/members/${encodeURIComponent(memberId)}`,
            { method: 'GET' }
        ),
};