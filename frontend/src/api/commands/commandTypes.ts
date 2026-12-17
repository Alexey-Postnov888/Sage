export type ExecutionStatus =
    | 'PENDING'
    | 'DISPATCHING'
    | 'RUNNING'
    | 'SUCCESS'
    | 'FAILED'
    | 'UNKNOWN';

export interface CommandResponse {
    executionId: string;
    status: ExecutionStatus;
}

export interface ExecutionResponse<TResult = unknown> {
    id: string;
    capabilityId: string;
    status: ExecutionStatus;
    result: TResult | null;
    error: string | null;
    createdAt: string;
    acceptedAt: string | null;
    completedAt: string | null;
}

export interface WorkspaceDto {
    id: string;
    userId?: string;
    ownerId?: string;
    title: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface ProjectDto {
    id: string;
    workspaceId: string;
    userId?: string;
    ownerId?: string;
    title: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface FolderDto {
    id: string;
    projectId: string;
    parentId: string | null;
    userId?: string;
    ownerId?: string;
    title: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface NoteDto {
    id: string;
    projectId: string;
    folderId: string;
    userId?: string;
    ownerId?: string;
    title: string;
    text: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface ProjectMemberDto {
    id?: string;
    projectId: string;
    memberId: string;
    role: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface CommandPayloadMap {
    // Workspaces
    'create.workspace': { title: string; userId: string };
    'update.workspace': { id: string; title: string };
    'change.workspace.owner': { id: string; userId: string };
    'delete.workspace': { id: string };

    // Projects
    'create.project': { workspaceId: string; userId: string; title: string };
    'update.project': { id: string; workspaceId: string; title: string };
    'change.project.owner': { id: string; userId: string };
    'change.project.workspace': { id: string; workspaceId: string };
    'delete.project': { id: string };

    // Folders
    'create.folder': {
        projectId: string;
        parentId: string | null;
        userId: string;
        title: string;
    };
    'update.folder': {
        id: string;
        projectId: string;
        parentId: string | null;
        title: string;
    };
    'change.folder.owner': { id: string; userId: string };
    'delete.folder': { id: string };

    // Notes
    'create.note': {
        projectId: string;
        folderId: string;
        userId: string;
        title: string;
        text: string;
    };
    'update.note': {
        id: string;
        projectId: string;
        folderId: string;
        title: string;
        text: string;
    };
    'change.note.owner': { id: string; userId: string };
    'delete.note': { id: string };

    // Project Members
    'create.project.member': { projectId: string; memberId: string; role: string };
    'update.project.member': { projectId: string; memberId: string; role: string };
    'delete.project.member': { projectId: string; memberId: string };
}

export type CommandCapabilityId = keyof CommandPayloadMap;

export interface CommandResultMap {
    // Workspaces
    'create.workspace': WorkspaceDto | null;
    'update.workspace': WorkspaceDto | null;
    'change.workspace.owner': WorkspaceDto | null;
    'delete.workspace': null;

    // Projects
    'create.project': ProjectDto | null;
    'update.project': ProjectDto | null;
    'change.project.owner': ProjectDto | null;
    'change.project.workspace': ProjectDto | null;
    'delete.project': null;

    // Folders
    'create.folder': FolderDto | null;
    'update.folder': FolderDto | null;
    'change.folder.owner': FolderDto | null;
    'delete.folder': null;

    // Notes
    'create.note': NoteDto | null;
    'update.note': NoteDto | null;
    'change.note.owner': NoteDto | null;
    'delete.note': null;

    // Project Members
    'create.project.member': ProjectMemberDto | null;
    'update.project.member': ProjectMemberDto | null;
    'delete.project.member': null;
}

export interface CommandRequestBody<K extends CommandCapabilityId = CommandCapabilityId> {
    capabilityId: K;
    payload: CommandPayloadMap[K];
}