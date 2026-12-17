import { ROOT_FOLDER_NAME } from '../api/constants';
import type { Folder } from '../types';

export function getProjectFolders(folders: Folder[], projectId: string | null): Folder[] {
    if (!projectId) return [];
    return folders.filter((f) => f.projectId === projectId);
}

export function getRootFolders(projectFolders: Folder[]): Folder[] {
    const ids = new Set(projectFolders.map((f) => f.id));
    return projectFolders.filter(
        (f) => !f.parentId || f.parentId === f.id || !ids.has(f.parentId)
    );
}

export function getChildFolders(projectFolders: Folder[], parentId: string): Folder[] {
    return projectFolders.filter((f) => f.parentId === parentId && f.id !== parentId);
}

export function getFolderPath(folders: Folder[], folderId: string | null): string {
    if (!folderId) return ROOT_FOLDER_NAME;

    const folderMap = new Map(folders.map((f) => [f.id, f]));
    const segments: string[] = [];
    const visited = new Set<string>();

    let current = folderMap.get(folderId);
    while (current && !visited.has(current.id)) {
        visited.add(current.id);
        segments.unshift(current.title);
        current = current.parentId ? folderMap.get(current.parentId) : undefined;
    }

    return segments.length > 0 ? segments.join(' / ') : ROOT_FOLDER_NAME;
}

export function isDescendantFolder(
    folders: Folder[],
    ancestorId: string,
    candidateId: string | null
): boolean {
    if (!candidateId) return false;
    if (ancestorId === candidateId) return true;

    const folderMap = new Map(folders.map((f) => [f.id, f]));
    const visited = new Set<string>();

    let current = folderMap.get(candidateId);
    while (current && !visited.has(current.id)) {
        visited.add(current.id);
        if (current.parentId === ancestorId) return true;
        current = current.parentId ? folderMap.get(current.parentId) : undefined;
    }

    return false;
}

export function getDefaultFolderId(folders: Folder[], projectId: string | null): string | null {
    const projectFolders = getProjectFolders(folders, projectId);
    if (projectFolders.length === 0) return null;

    const rootFolders = getRootFolders(projectFolders);
    const namedRoot = rootFolders.find((f) => f.title === ROOT_FOLDER_NAME);
    return namedRoot?.id ?? rootFolders[0]?.id ?? projectFolders[0].id;
}