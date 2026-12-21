import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { Folder, Note, Project, Workspace } from '../types';
import { ROOT_FOLDER_NAME } from '../api/constants';
import {
    workspaceApi,
    projectApi,
    folderApi,
    noteApi,
} from '../api/v1';
import {
    workspaceCommands,
    projectCommands,
    folderCommands,
    noteCommands,
} from '../api/commands';
import {
    getDefaultFolderId,
    getFolderPath,
    getProjectFolders,
    isDescendantFolder,
} from '../utils/folderTree';
import { useMultiAutoSave } from './useMultiAutoSave';

const ACTIVE_WORKSPACE_STORAGE_KEY = 'sage_active_workspace_id';
const ACTIVE_PROJECT_STORAGE_KEY = 'sage_active_project_id';
const ACTIVE_NOTE_STORAGE_KEY = 'sage_active_note_id';
const PENDING_DRAFTS_STORAGE_KEY = 'sage_pending_note_drafts';

interface NoteHistory {
    past: string[];
    future: string[];
}

function dedupeById<T extends { id: string }>(items: T[]): T[] {
    const seen = new Set<string>();
    return items.filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
    });
}

function upsertById<T extends { id: string }>(items: T[], item: T): T[] {
    return items.some((existing) => existing.id === item.id) ? items : [...items, item];
}

function readStorage(key: string): string | null {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function writeStorage(key: string, value: string | null): void {
    try {
        if (value) {
            localStorage.setItem(key, value);
        } else {
            localStorage.removeItem(key);
        }
    } catch {
        // игнорируем ошибки доступа к localStorage
    }
}

function readPendingDrafts(): Record<string, string> {
    try {
        const raw = localStorage.getItem(PENDING_DRAFTS_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw) as unknown;
        if (!parsed || typeof parsed !== 'object') return {};

        const result: Record<string, string> = {};
        for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
            if (typeof value === 'string') {
                result[key] = value;
            }
        }
        return result;
    } catch {
        return {};
    }
}

function writePendingDrafts(map: Record<string, string>): void {
    try {
        if (Object.keys(map).length === 0) {
            localStorage.removeItem(PENDING_DRAFTS_STORAGE_KEY);
        } else {
            localStorage.setItem(PENDING_DRAFTS_STORAGE_KEY, JSON.stringify(map));
        }
    } catch {
        // игнорируем ошибки доступа к localStorage
    }
}

function savePendingDraft(id: string, content: string): void {
    const current = readPendingDrafts();
    current[id] = content;
    writePendingDrafts(current);
}

function clearPendingDraft(id: string): void {
    const current = readPendingDrafts();
    if (!(id in current)) return;
    delete current[id];
    writePendingDrafts(current);
}

function getErrorMessage(err: unknown, fallback: string): string {
    return err instanceof Error && err.message ? err.message : fallback;
}

export function useNotes() {
    const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [folders, setFolders] = useState<Folder[]>([]);
    const [notes, setNotes] = useState<Note[]>([]);

    const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(() =>
        readStorage(ACTIVE_WORKSPACE_STORAGE_KEY)
    );
    const [activeProjectId, setActiveProjectId] = useState<string | null>(() =>
        readStorage(ACTIVE_PROJECT_STORAGE_KEY)
    );
    const [activeNoteId, setActiveNoteId] = useState<string | null>(null);

    const [drafts, setDrafts] = useState<Record<string, string>>({});
    const [histories, setHistories] = useState<Record<string, NoteHistory>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const workspacesRef = useRef<Workspace[]>(workspaces);
    workspacesRef.current = workspaces;

    const projectsRef = useRef<Project[]>(projects);
    projectsRef.current = projects;

    const foldersRef = useRef<Folder[]>(folders);
    foldersRef.current = folders;

    const notesRef = useRef<Note[]>(notes);
    notesRef.current = notes;

    const activeWorkspaceIdRef = useRef<string | null>(activeWorkspaceId);
    activeWorkspaceIdRef.current = activeWorkspaceId;

    const activeProjectIdRef = useRef<string | null>(activeProjectId);
    activeProjectIdRef.current = activeProjectId;

    const draftsRef = useRef<Record<string, string>>(drafts);
    draftsRef.current = drafts;

    const historiesRef = useRef<Record<string, NoteHistory>>(histories);
    historiesRef.current = histories;

    const lastEditTimeByNoteRef = useRef<Record<string, number>>({});

    const clearError = () => setError(null);

    const workspaceProjects = useMemo(
        () => projects.filter((p) => p.workspaceId === activeWorkspaceId),
        [projects, activeWorkspaceId]
    );

    const projectFolders = useMemo(
        () => getProjectFolders(folders, activeProjectId),
        [folders, activeProjectId]
    );

    const projectNotes = useMemo(
        () => (activeProjectId ? notes.filter((n) => n.projectId === activeProjectId) : []),
        [notes, activeProjectId]
    );

    const defaultFolderId = useMemo(
        () => getDefaultFolderId(folders, activeProjectId),
        [folders, activeProjectId]
    );

    const activeWorkspace = useMemo(
        () => workspaces.find((w) => w.id === activeWorkspaceId) ?? null,
        [workspaces, activeWorkspaceId]
    );

    const activeProject = useMemo(
        () => projects.find((p) => p.id === activeProjectId) ?? null,
        [projects, activeProjectId]
    );

    const getNoteContent = useCallback(
        (noteId: string | null): string => {
            if (!noteId) return '';
            if (noteId in drafts) return drafts[noteId];
            return notes.find((n) => n.id === noteId)?.content ?? '';
        },
        [drafts, notes]
    );

    const isNoteDirty = useCallback(
        (noteId: string | null): boolean => {
            if (!noteId || !(noteId in drafts)) return false;
            const note = notes.find((n) => n.id === noteId);
            return Boolean(note && drafts[noteId] !== note.content);
        },
        [drafts, notes]
    );

    const getNoteBreadcrumb = useCallback(
        (note: Note): string => {
            const projectTitle = projects.find((p) => p.id === note.projectId)?.title;
            const folderPath = getFolderPath(folders, note.folderId);
            return projectTitle ? `${projectTitle} / ${folderPath}` : folderPath;
        },
        [projects, folders]
    );

    const updateNoteContent = useCallback(
        (noteId: string, nextContent: string, immediate: boolean = false) => {
            const note = notesRef.current.find((n) => n.id === noteId);
            const currentContent = draftsRef.current[noteId] ?? note?.content ?? '';
            if (nextContent === currentContent) return;

            const now = Date.now();
            const lastEdit = lastEditTimeByNoteRef.current[noteId] ?? 0;
            const currentHistory = historiesRef.current[noteId] ?? { past: [], future: [] };
            const shouldPush =
                immediate || now - lastEdit > 400 || currentHistory.past.length === 0;

            if (shouldPush) {
                const nextHistories = {
                    ...historiesRef.current,
                    [noteId]: {
                        past: [...currentHistory.past.slice(-49), currentContent],
                        future: [],
                    },
                };
                historiesRef.current = nextHistories;
                setHistories(nextHistories);
            } else if (currentHistory.future.length > 0) {
                const nextHistories = {
                    ...historiesRef.current,
                    [noteId]: { ...currentHistory, future: [] },
                };
                historiesRef.current = nextHistories;
                setHistories(nextHistories);
            }

            lastEditTimeByNoteRef.current[noteId] = immediate ? 0 : now;

            const savedContent = note?.content ?? '';
            const nextDrafts = { ...draftsRef.current };
            if (nextContent === savedContent) {
                delete nextDrafts[noteId];
            } else {
                nextDrafts[noteId] = nextContent;
            }
            draftsRef.current = nextDrafts;
            setDrafts(nextDrafts);
        },
        []
    );

    const undoNote = useCallback((noteId: string) => {
        const noteHistory = historiesRef.current[noteId];
        if (!noteHistory || noteHistory.past.length === 0) return;

        const note = notesRef.current.find((n) => n.id === noteId);
        const currentContent = draftsRef.current[noteId] ?? note?.content ?? '';
        const previous = noteHistory.past[noteHistory.past.length - 1];

        const nextHistories = {
            ...historiesRef.current,
            [noteId]: {
                past: noteHistory.past.slice(0, -1),
                future: [currentContent, ...noteHistory.future.slice(0, 49)],
            },
        };
        historiesRef.current = nextHistories;
        setHistories(nextHistories);

        lastEditTimeByNoteRef.current[noteId] = 0;

        const savedContent = note?.content ?? '';
        const nextDrafts = { ...draftsRef.current };
        if (previous === savedContent) {
            delete nextDrafts[noteId];
        } else {
            nextDrafts[noteId] = previous;
        }
        draftsRef.current = nextDrafts;
        setDrafts(nextDrafts);
    }, []);

    const redoNote = useCallback((noteId: string) => {
        const noteHistory = historiesRef.current[noteId];
        if (!noteHistory || noteHistory.future.length === 0) return;

        const note = notesRef.current.find((n) => n.id === noteId);
        const currentContent = draftsRef.current[noteId] ?? note?.content ?? '';
        const next = noteHistory.future[0];

        const nextHistories = {
            ...historiesRef.current,
            [noteId]: {
                past: [...noteHistory.past.slice(-49), currentContent],
                future: noteHistory.future.slice(1),
            },
        };
        historiesRef.current = nextHistories;
        setHistories(nextHistories);

        lastEditTimeByNoteRef.current[noteId] = 0;

        const savedContent = note?.content ?? '';
        const nextDrafts = { ...draftsRef.current };
        if (next === savedContent) {
            delete nextDrafts[noteId];
        } else {
            nextDrafts[noteId] = next;
        }
        draftsRef.current = nextDrafts;
        setDrafts(nextDrafts);
    }, []);

    const canUndoNote = useCallback(
        (noteId: string | null): boolean => {
            if (!noteId) return false;
            return (histories[noteId]?.past.length ?? 0) > 0;
        },
        [histories]
    );

    const canRedoNote = useCallback(
        (noteId: string | null): boolean => {
            if (!noteId) return false;
            return (histories[noteId]?.future.length ?? 0) > 0;
        },
        [histories]
    );

    const fetchData = useCallback(async (restoreInitial: boolean = false): Promise<Note[]> => {
        const [wsRes, projRes, folderRes, noteRes] = await Promise.allSettled([
            workspaceApi.getAll(),
            projectApi.getAll(),
            folderApi.getAll(),
            noteApi.getAll(),
        ]);

        const failedSections: string[] = [];

        const mappedWorkspaces: Workspace[] = dedupeById(
            wsRes.status === 'fulfilled' && Array.isArray(wsRes.value)
                ? wsRes.value.map((w) => ({
                    id: w.id,
                    title: w.title || 'Без названия',
                    userId: w.userId,
                }))
                : (failedSections.push('воркспейсы'), workspacesRef.current)
        );

        const mappedProjects: Project[] = dedupeById(
            projRes.status === 'fulfilled' && Array.isArray(projRes.value)
                ? projRes.value.map((p) => ({
                    id: p.id,
                    workspaceId: p.workspaceId,
                    title: p.title || 'Без названия',
                    userId: p.userId,
                }))
                : (failedSections.push('проекты'), projectsRef.current)
        );

        const mappedFolders: Folder[] = dedupeById(
            folderRes.status === 'fulfilled' && Array.isArray(folderRes.value)
                ? folderRes.value.map((f) => ({
                    id: f.id,
                    projectId: f.projectId,
                    parentId: f.parentId ?? null,
                    title: f.title || 'Без названия',
                    userId: f.userId,
                }))
                : (failedSections.push('папки'), foldersRef.current)
        );

        const folderTitleMap = new Map(mappedFolders.map((f) => [f.id, f.title]));

        const mappedNotes: Note[] = dedupeById(
            noteRes.status === 'fulfilled' && Array.isArray(noteRes.value)
                ? noteRes.value
                    .filter((n) => n.title || n.text)
                    .map((n) => {
                        const resolvedFolderId =
                            n.folderId ?? getDefaultFolderId(mappedFolders, n.projectId) ?? '';
                        return {
                            id: n.id,
                            projectId: n.projectId,
                            folderId: resolvedFolderId,
                            title: n.title || 'Без названия',
                            content: n.text || '',
                            folder: folderTitleMap.get(resolvedFolderId) || ROOT_FOLDER_NAME,
                        };
                    })
                : (failedSections.push('заметки'), notesRef.current)
        );

        if (failedSections.length > 0) {
            setError(`Не удалось загрузить: ${failedSections.join(', ')}.`);
        }

        if (restoreInitial && noteRes.status === 'fulfilled') {
            const pendingDrafts = readPendingDrafts();
            for (const [draftId, draftContent] of Object.entries(pendingDrafts)) {
                const noteIndex = mappedNotes.findIndex((n) => n.id === draftId);
                if (noteIndex === -1 || mappedNotes[noteIndex].content === draftContent) {
                    clearPendingDraft(draftId);
                    continue;
                }

                const noteToSync = mappedNotes[noteIndex];
                mappedNotes[noteIndex] = { ...noteToSync, content: draftContent };

                if (noteToSync.folderId) {
                    void noteCommands
                        .update(
                            noteToSync.id,
                            noteToSync.projectId,
                            noteToSync.folderId,
                            noteToSync.title,
                            draftContent
                        )
                        .then(() => clearPendingDraft(noteToSync.id))
                        .catch((err) => console.error('Ошибка синхронизации черновика:', err));
                }
            }
        }

        // Синхронно обновляем refs, чтобы код сразу после await fetchData() видел актуальные списки
        workspacesRef.current = mappedWorkspaces;
        projectsRef.current = mappedProjects;
        foldersRef.current = mappedFolders;
        notesRef.current = mappedNotes;

        setWorkspaces(mappedWorkspaces);
        setProjects(mappedProjects);
        setFolders(mappedFolders);
        setNotes(mappedNotes);

        const nextWorkspaceId =
            mappedWorkspaces.find((w) => w.id === activeWorkspaceIdRef.current)?.id ??
            mappedWorkspaces[0]?.id ??
            null;
        activeWorkspaceIdRef.current = nextWorkspaceId;
        setActiveWorkspaceId(nextWorkspaceId);

        const wsProjects = mappedProjects.filter((p) => p.workspaceId === nextWorkspaceId);
        const nextProjectId =
            wsProjects.find((p) => p.id === activeProjectIdRef.current)?.id ??
            wsProjects[0]?.id ??
            null;
        activeProjectIdRef.current = nextProjectId;
        setActiveProjectId(nextProjectId);

        if (restoreInitial && mappedNotes.length > 0 && !activeNoteId) {
            const savedNoteId = readStorage(ACTIVE_NOTE_STORAGE_KEY);
            const initialNote =
                (savedNoteId ? mappedNotes.find((n) => n.id === savedNoteId) : undefined) ??
                mappedNotes.find((n) => n.projectId === nextProjectId) ??
                mappedNotes[0];

            setActiveNoteId(initialNote.id);
        }

        return mappedNotes;
    }, [activeNoteId]);

    useEffect(() => {
        fetchData(true).finally(() => setIsLoading(false));
    }, []);

    useEffect(() => {
        if (isLoading) return;
        writeStorage(ACTIVE_WORKSPACE_STORAGE_KEY, activeWorkspaceId);
    }, [activeWorkspaceId, isLoading]);

    useEffect(() => {
        if (isLoading) return;
        writeStorage(ACTIVE_PROJECT_STORAGE_KEY, activeProjectId);
    }, [activeProjectId, isLoading]);

    useEffect(() => {
        if (isLoading) return;
        writeStorage(ACTIVE_NOTE_STORAGE_KEY, activeNoteId);
    }, [activeNoteId, isLoading]);

    const selectWorkspace = useCallback((workspaceId: string) => {
        activeWorkspaceIdRef.current = workspaceId;
        setActiveWorkspaceId(workspaceId);
        const wsProjects = projectsRef.current.filter((p) => p.workspaceId === workspaceId);
        const nextProjectId = wsProjects[0]?.id ?? null;
        activeProjectIdRef.current = nextProjectId;
        setActiveProjectId(nextProjectId);
    }, []);

    const selectProject = useCallback((projectId: string) => {
        const target = projectsRef.current.find((p) => p.id === projectId);
        if (!target) return;
        activeWorkspaceIdRef.current = target.workspaceId;
        activeProjectIdRef.current = target.id;
        setActiveWorkspaceId(target.workspaceId);
        setActiveProjectId(target.id);
    }, []);

    const activeNote = notes.find((n) => n.id === activeNoteId) || null;
    const content = getNoteContent(activeNoteId);

    const saveContent = useCallback(
        async (
            targetNoteId?: string,
            textToSave?: string,
            noteTitle?: string,
            options?: { keepalive?: boolean }
        ): Promise<boolean> => {
            const id = targetNoteId || activeNoteId;
            if (!id) return false;

            const existingNote = notesRef.current.find((n) => n.id === id);
            if (!existingNote) return false;

            const resolvedFolderId =
                existingNote.folderId ||
                getDefaultFolderId(foldersRef.current, existingNote.projectId);
            if (!resolvedFolderId) return false;

            const title = noteTitle || existingNote.title;
            const finalText =
                textToSave !== undefined
                    ? textToSave
                    : draftsRef.current[id] ?? existingNote.content;

            if (options?.keepalive) {
                savePendingDraft(id, finalText);
                try {
                    await noteCommands.updateKeepalive(
                        id,
                        existingNote.projectId,
                        resolvedFolderId,
                        title,
                        finalText
                    );
                    return true;
                } catch (err) {
                    console.error('Ошибка keepalive-сохранения:', err);
                    return false;
                }
            }

            try {
                await noteCommands.update(
                    id,
                    existingNote.projectId,
                    resolvedFolderId,
                    title,
                    finalText
                );
                clearPendingDraft(id);
                setNotes((prev) =>
                    prev.map((n) =>
                        n.id === id
                            ? { ...n, folderId: resolvedFolderId, content: finalText, title }
                            : n
                    )
                );
                if (draftsRef.current[id] === finalText) {
                    const nextDrafts = { ...draftsRef.current };
                    delete nextDrafts[id];
                    draftsRef.current = nextDrafts;
                    setDrafts(nextDrafts);
                }
                return true;
            } catch (err) {
                console.error('Ошибка сохранения заметки:', err);
                setError(getErrorMessage(err, 'Не удалось сохранить заметку.'));
                return false;
            }
        },
        [activeNoteId]
    );

    const {
        getSaveStatus,
        saveNoteNow,
        flushNoteSave,
        flushAllDirty,
        cancelNoteAutoSave,
    } = useMultiAutoSave({
        notes,
        drafts,
        onSave: (id, text, title, options) => saveContent(id, text, title, options),
        intervalMs: 60_000,
    });

    const setContent = useCallback(
        (nextContent: string) => {
            if (!activeNoteId) return;
            const saved = notesRef.current.find((n) => n.id === activeNoteId)?.content ?? '';
            const nextDrafts = { ...draftsRef.current };
            if (nextContent === saved) {
                delete nextDrafts[activeNoteId];
            } else {
                nextDrafts[activeNoteId] = nextContent;
            }
            draftsRef.current = nextDrafts;
            setDrafts(nextDrafts);
        },
        [activeNoteId]
    );

    // --- Workspaces ---

    const createWorkspace = async (title: string): Promise<Workspace | null> => {
        const trimmed = title.trim();
        if (!trimmed) return null;

        const existingIds = new Set(workspacesRef.current.map((w) => w.id));

        try {
            const result = await workspaceCommands.create(trimmed);
            await fetchData();

            const created =
                (result?.id
                    ? workspacesRef.current.find((w) => w.id === result.id)
                    : undefined) ??
                workspacesRef.current.find((w) => !existingIds.has(w.id)) ??
                (result?.id
                    ? { id: result.id, title: result.title || trimmed, userId: result.userId }
                    : null);

            if (created) {
                setWorkspaces((prev) => {
                    const next = upsertById(prev, created);
                    workspacesRef.current = next;
                    return next;
                });
                selectWorkspace(created.id);
            }

            return created;
        } catch (err) {
            console.error('Ошибка создания воркспейса:', err);
            setError(getErrorMessage(err, 'Не удалось создать воркспейс.'));
            return null;
        }
    };

    const renameWorkspace = async (id: string, newTitle: string): Promise<boolean> => {
        const trimmed = newTitle.trim();
        if (!trimmed) return false;

        try {
            await workspaceCommands.update(id, trimmed);
            setWorkspaces((prev) => prev.map((w) => (w.id === id ? { ...w, title: trimmed } : w)));
            return true;
        } catch (err) {
            console.error('Ошибка переименования воркспейса:', err);
            setError(getErrorMessage(err, 'Не удалось переименовать воркспейс.'));
            return false;
        }
    };

    const deleteWorkspace = async (id: string): Promise<boolean> => {
        try {
            await workspaceCommands.delete(id);
            await fetchData();
            return true;
        } catch (err) {
            console.error('Ошибка удаления воркспейса:', err);
            setError(getErrorMessage(err, 'Не удалось удалить воркспейс.'));
            return false;
        }
    };

    // --- Projects ---

    const createProject = async (
        title: string,
        workspaceId?: string | null
    ): Promise<Project | null> => {
        const trimmed = title.trim();
        const targetWorkspaceId = workspaceId ?? activeWorkspaceIdRef.current;
        if (!trimmed || !targetWorkspaceId) return null;

        const existingIds = new Set(projectsRef.current.map((p) => p.id));

        try {
            const result = await projectCommands.create(targetWorkspaceId, trimmed);
            await fetchData();

            const created =
                (result?.id
                    ? projectsRef.current.find((p) => p.id === result.id)
                    : undefined) ??
                projectsRef.current.find((p) => !existingIds.has(p.id)) ??
                (result?.id
                    ? {
                        id: result.id,
                        workspaceId: targetWorkspaceId,
                        title: result.title || trimmed,
                        userId: result.userId,
                    }
                    : null);

            if (created) {
                setProjects((prev) => {
                    const next = upsertById(prev, created);
                    projectsRef.current = next;
                    return next;
                });
                activeWorkspaceIdRef.current = created.workspaceId;
                activeProjectIdRef.current = created.id;
                setActiveWorkspaceId(created.workspaceId);
                setActiveProjectId(created.id);
            }

            return created;
        } catch (err) {
            console.error('Ошибка создания проекта:', err);
            setError(getErrorMessage(err, 'Не удалось создать проект.'));
            return null;
        }
    };

    const renameProject = async (id: string, newTitle: string): Promise<boolean> => {
        const trimmed = newTitle.trim();
        const project = projectsRef.current.find((p) => p.id === id);
        if (!trimmed || !project) return false;

        try {
            await projectCommands.update(id, project.workspaceId, trimmed);
            setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, title: trimmed } : p)));
            return true;
        } catch (err) {
            console.error('Ошибка переименования проекта:', err);
            setError(getErrorMessage(err, 'Не удалось переименовать проект.'));
            return false;
        }
    };

    const deleteProject = async (id: string): Promise<boolean> => {
        notesRef.current
            .filter((n) => n.projectId === id)
            .forEach((n) => {
                cancelNoteAutoSave(n.id);
                clearPendingDraft(n.id);
            });

        try {
            await projectCommands.delete(id);
            await fetchData();
            return true;
        } catch (err) {
            console.error('Ошибка удаления проекта:', err);
            setError(getErrorMessage(err, 'Не удалось удалить проект.'));
            return false;
        }
    };

    // --- Folders ---

    const createFolder = async (
        title: string,
        parentId: string | null = null,
        projectId?: string | null
    ): Promise<Folder | null> => {
        const trimmed = title.trim();
        const targetProjectId = projectId ?? activeProjectIdRef.current;
        if (!trimmed || !targetProjectId) return null;

        const existingIds = new Set(foldersRef.current.map((f) => f.id));

        try {
            const result = await folderCommands.create(targetProjectId, parentId, trimmed);
            await fetchData();

            const created =
                (result?.id
                    ? foldersRef.current.find((f) => f.id === result.id)
                    : undefined) ??
                foldersRef.current.find((f) => !existingIds.has(f.id)) ??
                (result?.id
                    ? {
                        id: result.id,
                        projectId: targetProjectId,
                        parentId,
                        title: result.title || trimmed,
                        userId: result.userId,
                    }
                    : null);

            if (created) {
                setFolders((prev) => {
                    const next = upsertById(prev, created);
                    foldersRef.current = next;
                    return next;
                });
            }

            return created;
        } catch (err) {
            console.error('Ошибка создания папки:', err);
            setError(getErrorMessage(err, 'Не удалось создать папку.'));
            return null;
        }
    };

    const renameFolder = async (folderId: string, newTitle: string): Promise<boolean> => {
        const trimmed = newTitle.trim();
        const folder = foldersRef.current.find((f) => f.id === folderId);
        if (!trimmed || !folder) return false;

        try {
            await folderCommands.update(folder.id, folder.projectId, folder.parentId, trimmed);
            setFolders((prev) =>
                prev.map((f) => (f.id === folderId ? { ...f, title: trimmed } : f))
            );
            setNotes((prev) =>
                prev.map((n) => (n.folderId === folderId ? { ...n, folder: trimmed } : n))
            );
            return true;
        } catch (err) {
            console.error('Ошибка переименования папки:', err);
            setError(getErrorMessage(err, 'Не удалось переименовать папку.'));
            return false;
        }
    };

    const moveFolder = async (
        folderId: string,
        targetParentId: string | null
    ): Promise<boolean> => {
        const folder = foldersRef.current.find((f) => f.id === folderId);
        if (!folder || folder.parentId === targetParentId) return false;
        if (isDescendantFolder(foldersRef.current, folderId, targetParentId)) return false;

        const targetParent = targetParentId
            ? foldersRef.current.find((f) => f.id === targetParentId)
            : null;
        const nextProjectId = targetParent?.projectId ?? folder.projectId;
        const previousParentId = folder.parentId;
        const previousProjectId = folder.projectId;

        setFolders((prev) =>
            prev.map((f) =>
                f.id === folderId
                    ? { ...f, parentId: targetParentId, projectId: nextProjectId }
                    : f
            )
        );

        try {
            await folderCommands.update(folder.id, nextProjectId, targetParentId, folder.title);
            return true;
        } catch (err) {
            console.error('Ошибка перемещения папки:', err);
            setFolders((prev) =>
                prev.map((f) =>
                    f.id === folderId
                        ? { ...f, parentId: previousParentId, projectId: previousProjectId }
                        : f
                )
            );
            setError(getErrorMessage(err, 'Не удалось переместить папку.'));
            return false;
        }
    };

    const deleteFolder = async (folderId: string): Promise<boolean> => {
        const affectedNotes = notesRef.current.filter(
            (n) =>
                n.folderId === folderId ||
                isDescendantFolder(foldersRef.current, folderId, n.folderId)
        );
        affectedNotes.forEach((n) => {
            cancelNoteAutoSave(n.id);
            clearPendingDraft(n.id);
        });

        try {
            await folderCommands.delete(folderId);
            const updatedNotes = await fetchData();
            if (activeNoteId && !updatedNotes.some((n) => n.id === activeNoteId)) {
                setActiveNoteId(updatedNotes[0]?.id ?? null);
            }
            return true;
        } catch (err) {
            console.error('Ошибка удаления папки:', err);
            setError(getErrorMessage(err, 'Не удалось удалить папку.'));
            return false;
        }
    };

    // --- Notes ---

    const createNote = async (
        title: string,
        folderId?: string | null,
        initialText: string = '',
        options?: { select?: boolean }
    ): Promise<Note | null> => {
        const trimmed = title.trim();
        if (!trimmed) return null;

        let targetFolder = folderId
            ? foldersRef.current.find((f) => f.id === folderId) ?? null
            : null;

        if (!targetFolder) {
            const fallbackId = getDefaultFolderId(
                foldersRef.current,
                activeProjectIdRef.current
            );
            targetFolder = fallbackId
                ? foldersRef.current.find((f) => f.id === fallbackId) ?? null
                : null;
        }

        if (!targetFolder && activeProjectIdRef.current) {
            targetFolder = await createFolder(ROOT_FOLDER_NAME, null, activeProjectIdRef.current);
        }

        if (!targetFolder) {
            setError('Сначала создайте проект и папку для новой заметки.');
            return null;
        }

        if (options?.select && activeNoteId) {
            await flushNoteSave(activeNoteId);
        }

        const existingIds = new Set(notesRef.current.map((n) => n.id));

        try {
            const result = await noteCommands.create(
                targetFolder.projectId,
                targetFolder.id,
                trimmed,
                initialText
            );
            const updatedNotes = await fetchData();

            const createdNote =
                (result?.id
                    ? updatedNotes.find((n) => n.id === result.id)
                    : undefined) ??
                updatedNotes.find((n) => !existingIds.has(n.id)) ??
                updatedNotes.find(
                    (n) => n.title === trimmed && n.folderId === targetFolder!.id
                ) ??
                (result?.id
                    ? {
                        id: result.id,
                        projectId: targetFolder.projectId,
                        folderId: targetFolder.id,
                        title: result.title || trimmed,
                        content: result.text ?? initialText,
                        folder: targetFolder.title,
                    }
                    : null);

            if (createdNote) {
                setNotes((prev) => {
                    const next = upsertById(prev, createdNote);
                    notesRef.current = next;
                    return next;
                });
                if (options?.select) {
                    setActiveNoteId(createdNote.id);
                }
            }

            return createdNote;
        } catch (err) {
            console.error('Ошибка создания заметки:', err);
            setError(getErrorMessage(err, 'Не удалось создать заметку.'));
            return null;
        }
    };

    const deleteNote = async (id: string) => {
        cancelNoteAutoSave(id);
        clearPendingDraft(id);

        try {
            await noteCommands.delete(id);
            const remainingNotes = notesRef.current.filter((n) => n.id !== id);
            notesRef.current = remainingNotes;
            setNotes((prev) => prev.filter((n) => n.id !== id));

            if (id in draftsRef.current) {
                const nextDrafts = { ...draftsRef.current };
                delete nextDrafts[id];
                draftsRef.current = nextDrafts;
                setDrafts(nextDrafts);
            }

            if (id in historiesRef.current) {
                const nextHistories = { ...historiesRef.current };
                delete nextHistories[id];
                historiesRef.current = nextHistories;
                setHistories(nextHistories);
            }

            delete lastEditTimeByNoteRef.current[id];

            if (activeNoteId === id) {
                setActiveNoteId(remainingNotes[0]?.id ?? null);
            }
        } catch (err) {
            console.error('Ошибка удаления заметки:', err);
            setError(getErrorMessage(err, 'Не удалось удалить заметку.'));
        }
    };

    const selectNote = (note: Note) => {
        if (note.id === activeNoteId) return;

        if (activeNoteId) {
            void flushNoteSave(activeNoteId);
        }

        setActiveNoteId(note.id);
    };

    const moveNote = async (id: string, targetFolderId: string): Promise<boolean> => {
        const note = notesRef.current.find((n) => n.id === id);
        const targetFolder = foldersRef.current.find((f) => f.id === targetFolderId);
        if (!note || !targetFolder || note.folderId === targetFolderId) return false;

        const previousNote = note;
        const textToPersist = draftsRef.current[id] ?? note.content;

        cancelNoteAutoSave(id);

        setNotes((prev) =>
            prev.map((n) =>
                n.id === id
                    ? {
                        ...n,
                        projectId: targetFolder.projectId,
                        folderId: targetFolder.id,
                        folder: targetFolder.title,
                        content: textToPersist,
                    }
                    : n
            )
        );

        try {
            await noteCommands.update(
                id,
                targetFolder.projectId,
                targetFolder.id,
                note.title,
                textToPersist
            );
            clearPendingDraft(id);
            if (draftsRef.current[id] === textToPersist) {
                const nextDrafts = { ...draftsRef.current };
                delete nextDrafts[id];
                draftsRef.current = nextDrafts;
                setDrafts(nextDrafts);
            }
            return true;
        } catch (err) {
            console.error('Ошибка перемещения заметки:', err);
            setNotes((prev) => prev.map((n) => (n.id === id ? previousNote : n)));
            setError(getErrorMessage(err, 'Не удалось переместить заметку.'));
            return false;
        }
    };

    const renameNote = async (id: string, newTitle: string) => {
        const trimmed = newTitle.trim();
        const note = notesRef.current.find((n) => n.id === id);
        if (!note || !trimmed) return;

        const resolvedFolderId =
            note.folderId || getDefaultFolderId(foldersRef.current, note.projectId);
        if (!resolvedFolderId) return;

        const textToPersist = draftsRef.current[id] ?? note.content;
        cancelNoteAutoSave(id);

        try {
            await noteCommands.update(id, note.projectId, resolvedFolderId, trimmed, textToPersist);
            clearPendingDraft(id);
            setNotes((prev) =>
                prev.map((n) =>
                    n.id === id
                        ? { ...n, folderId: resolvedFolderId, title: trimmed, content: textToPersist }
                        : n
                )
            );
            if (draftsRef.current[id] === textToPersist) {
                const nextDrafts = { ...draftsRef.current };
                delete nextDrafts[id];
                draftsRef.current = nextDrafts;
                setDrafts(nextDrafts);
            }
        } catch (err) {
            console.error('Ошибка переименования заметки:', err);
            setError(getErrorMessage(err, 'Не удалось переименовать заметку.'));
        }
    };

    return {
        workspaces,
        projects,
        workspaceProjects,
        folders,
        projectFolders,
        notes,
        projectNotes,
        activeWorkspaceId,
        activeWorkspace,
        activeProjectId,
        activeProject,
        defaultFolderId,
        activeNoteId,
        activeNote,
        content,
        setContent,
        selectWorkspace,
        selectProject,
        getNoteBreadcrumb,
        updateContent: (nextContent: string, immediate: boolean = false) => {
            if (activeNoteId) updateNoteContent(activeNoteId, nextContent, immediate);
        },
        undo: () => {
            if (activeNoteId) undoNote(activeNoteId);
        },
        redo: () => {
            if (activeNoteId) redoNote(activeNoteId);
        },
        canUndo: canUndoNote(activeNoteId),
        canRedo: canRedoNote(activeNoteId),
        saveStatus: getSaveStatus(activeNoteId),
        isDirty: isNoteDirty(activeNoteId),
        saveNow: () => (activeNoteId ? saveNoteNow(activeNoteId) : Promise.resolve(false)),
        getNoteContent,
        updateNoteContent,
        undoNote,
        redoNote,
        canUndoNote,
        canRedoNote,
        getSaveStatus,
        isNoteDirty,
        saveNoteNow,
        flushNoteSave,
        flushAllDirty,
        createWorkspace,
        renameWorkspace,
        deleteWorkspace,
        createProject,
        renameProject,
        deleteProject,
        createFolder,
        renameFolder,
        moveFolder,
        deleteFolder,
        selectNote,
        createNote,
        deleteNote,
        moveNote,
        renameNote,
        saveContent,
        isLoading,
        error,
        clearError,
        fetchData,
        setActiveNoteId,
    };
}