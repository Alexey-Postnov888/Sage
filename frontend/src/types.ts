export interface Workspace {
    id: string;
    title: string;
    userId?: string;
}

export interface Project {
    id: string;
    workspaceId: string;
    title: string;
    userId?: string;
}

export interface Folder {
    id: string;
    projectId: string;
    parentId: string | null;
    title: string;
    userId?: string;
}

export interface Note {
    id: string;
    projectId: string;
    folderId: string | null;
    title: string;
    content: string;
    folder: string;
}

export interface ChatMessage {
    id: number;
    role: 'user' | 'assistant';
    text: string;
}

export type MenuContext =
    | { type: 'global'; x: number; y: number }
    | { type: 'note'; id: string; x: number; y: number }
    | { type: 'folder'; id: string; x: number; y: number };