import { request } from '../request';
import type { NoteDto } from '../commands/commandTypes';

const NOTES_BASE_URL = '/api/v1/notes';

export const noteApi = {
    getAll: (): Promise<NoteDto[]> =>
        request<NoteDto[]>(`${NOTES_BASE_URL}/`, { method: 'GET' }),

    getById: (noteId: string): Promise<NoteDto> =>
        request<NoteDto>(`${NOTES_BASE_URL}/${noteId}`, { method: 'GET' }),
};