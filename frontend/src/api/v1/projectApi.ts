import { DEFAULT_USER_ID } from '../constants';
import { request } from '../request';
import type { ProjectDto } from '../commands/commandTypes';

const PROJECTS_BASE_URL = '/api/v1/projects';

export const projectApi = {
    // Требует @RequestParam String userId вместо @RequestBody в ProjectController.getAllProjects
    getAll: (userId: string = DEFAULT_USER_ID): Promise<ProjectDto[]> =>
        request<ProjectDto[]>(
            `${PROJECTS_BASE_URL}/?userId=${encodeURIComponent(userId)}`,
            { method: 'GET' }
        ),

    getById: (projectId: string): Promise<ProjectDto> =>
        request<ProjectDto>(`${PROJECTS_BASE_URL}/${projectId}`, { method: 'GET' }),
};