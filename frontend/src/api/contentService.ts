import { DEFAULT_USER_ID } from './constants';
import { request } from './request';

export interface BackendNote {
    id: string;
    userId: string;
    projectId: string;
    title: string;
    text: string;
    createdAt: string;
    updatedAt: string;
}

export interface BackendProject {
    id: string;
    userId: string;
    workspaceId: string;
    title: string;
    createdAt: string;
    updatedAt: string;
}

export interface BackendFileInfo {
    id: string;
    noteId: string;
    fid: string;
    filename: string;
    bucket: string;
    key: string;
    url: string;
    extension: string;
    mimeType: string;
    size: number;
    createdAt: string;
    updatedAt: string;
}

export interface OcrRequest {
    noteId: string;
    fileId: string;
    bucketName: string;
    objectKey: string;
}

export interface UploadedFileData {
    id: string;
    filename: string;
    bucket: string;
    key: string;
    extension: string;
}

interface OcrResponse {
    text?: string;
}

export const notesApi = {
    create: async (projectId: string, title: string, text: string): Promise<void> => {
        await request('/api/notes/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: DEFAULT_USER_ID,
                projectId,
                title,
                text,
            }),
        });
    },

    update: async (
        id: string,
        projectId: string,
        title: string,
        text: string,
        options?: { keepalive?: boolean }
    ): Promise<void> => {
        const body = JSON.stringify({
            userId: DEFAULT_USER_ID,
            projectId,
            title,
            text,
        });

        const useKeepalive = Boolean(options?.keepalive && body.length < 60_000);

        await request(`/api/notes/update/${id}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body,
            keepalive: useKeepalive,
        });
    },

    delete: async (id: string): Promise<void> => {
        await request(`/api/notes/delete/${id}`, { method: 'DELETE' });
    },

    getAll: async (): Promise<BackendNote[]> => {
        return request<BackendNote[]>('/api/notes/');
    },
};

export const projectsApi = {
    create: async (workspaceId: string, title: string): Promise<void> => {
        await request('/api/project/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: DEFAULT_USER_ID,
                workspaceId,
                title,
            }),
        });
    },

    update: async (projectId: string, workspaceId: string, newTitle: string): Promise<void> => {
        await request(`/api/project/update/${projectId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: DEFAULT_USER_ID,
                workspaceId,
                title: newTitle,
            }),
        });
    },

    delete: async (id: string): Promise<void> => {
        await request(`/api/project/delete/${id}`, { method: 'DELETE' });
    },

    getAll: async (): Promise<BackendProject[]> => {
        return request<BackendProject[]>('/api/project/');
    },
};

export const filesApi = {
    upload: async (noteId: string, file: File): Promise<void> => {
        const formData = new FormData();
        formData.append('noteId', noteId);
        formData.append('userId', DEFAULT_USER_ID);
        formData.append('file', file);

        await request('/api/files/upload', {
            method: 'POST',
            body: formData,
        });
    },

    getAllFilesInfo: async (): Promise<BackendFileInfo[]> => {
        return request<BackendFileInfo[]>('/api/files/info');
    },
};

export const ocrApi = {
    recognize: async (data: OcrRequest): Promise<string | null> => {
        const json = await request<OcrResponse>('/api/ocr/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });

        if (json?.text && typeof json.text === 'string' && json.text.trim() !== '') {
            return json.text;
        }

        return null;
    },
};