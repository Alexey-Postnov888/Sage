import { DEFAULT_USER_ID } from '../constants';
import { request } from '../request';

export const FILE_API_BASE_URL = '/api/v1/files';

export interface FileInfoDto {
    id: string;
    userId: string;
    noteId: string;
    fid: string;
    filename: string;
    bucket: string;
    key: string;
    extension: string;
    mimeType: string;
    size: number;
    createdAt: string;
    updatedAt: string;
}

export const fileApi = {
    upload: async (
        noteId: string,
        file: File,
        userId: string = DEFAULT_USER_ID
    ): Promise<FileInfoDto> => {
        const formData = new FormData();
        formData.append('noteId', noteId);
        formData.append('userId', userId);
        formData.append('file', file);

        return request<FileInfoDto>(`${FILE_API_BASE_URL}/upload`, {
            method: 'POST',
            body: formData,
        });
    },

    getDownloadUrl: (fileId: string): string => `${FILE_API_BASE_URL}/download/${fileId}`,

    getPresignedUrl: async (fileId: string): Promise<string> => {
        const response = await fetch(`${FILE_API_BASE_URL}/presigned-url/${fileId}`, {
            method: 'GET',
        });

        if (!response.ok) {
            throw new Error(`Не удалось получить ссылку на файл (код ${response.status}).`);
        }

        const raw = (await response.text()).trim();
        return raw.replace(/^"|"$/g, '');
    },

    getAllInfo: (): Promise<FileInfoDto[]> =>
        request<FileInfoDto[]>(`${FILE_API_BASE_URL}/info`, { method: 'GET' }),

    getInfoById: (fileId: string): Promise<FileInfoDto> =>
        request<FileInfoDto>(`${FILE_API_BASE_URL}/info/${fileId}`, { method: 'GET' }),

    list: (bucket: string): Promise<string[]> =>
        request<string[]>(
            `${FILE_API_BASE_URL}/list?bucket=${encodeURIComponent(bucket)}`,
            { method: 'GET' }
        ),

    delete: (fileId: string): Promise<string> =>
        request<string>(`${FILE_API_BASE_URL}/delete/${fileId}`, { method: 'DELETE' }),
};