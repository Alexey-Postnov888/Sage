import { request } from '../request';
import { DEFAULT_USER_ID } from '../constants';
import type { NoteDto } from '../commands/commandTypes';

const NOTES_BASE_URL = '/api/v1/notes';

export const noteApi = {
    getAll: (userId: string = DEFAULT_USER_ID): Promise<NoteDto[]> =>
        request<NoteDto[]>(
            `${NOTES_BASE_URL}/?userId=${encodeURIComponent(userId)}`,
            { method: 'GET' }
        ),

    getById: (noteId: string): Promise<NoteDto> =>
        request<NoteDto>(`${NOTES_BASE_URL}/${noteId}`, { method: 'GET' }),
};