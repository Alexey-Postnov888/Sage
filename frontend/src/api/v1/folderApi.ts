import { request } from '../request';
import { DEFAULT_USER_ID } from '../constants';
import type { FolderDto } from '../commands/commandTypes';

const FOLDERS_BASE_URL = '/api/v1/folders';

export const folderApi = {
    getAll: (userId: string = DEFAULT_USER_ID): Promise<FolderDto[]> =>
        request<FolderDto[]>(
            `${FOLDERS_BASE_URL}/?userId=${encodeURIComponent(userId)}`,
            { method: 'GET' }
        ),

    getById: (folderId: string): Promise<FolderDto> =>
        request<FolderDto>(`${FOLDERS_BASE_URL}/${folderId}`, { method: 'GET' }),
};