import { request } from '../request';
import type { FolderDto } from '../commands/commandTypes';

const FOLDERS_BASE_URL = '/api/v1/folders';

export const folderApi = {
    getAll: (): Promise<FolderDto[]> =>
        request<FolderDto[]>(`${FOLDERS_BASE_URL}/`, { method: 'GET' }),

    getById: (folderId: string): Promise<FolderDto> =>
        request<FolderDto>(`${FOLDERS_BASE_URL}/${folderId}`, { method: 'GET' }),
};