import { useState, useEffect, useRef, useCallback } from 'react';
import type { Note } from '../types';
import { DEFAULT_WORKSPACE_ID, ROOT_FOLDER_NAME } from '../api/constants';
import { notesApi, projectsApi, type BackendProject } from '../api/contentService';
import { useMultiAutoSave } from './useMultiAutoSave';

const ACTIVE_NOTE_STORAGE_KEY = 'sage_active_note_id';
const PENDING_DRAFTS_STORAGE_KEY = 'sage_pending_note_drafts';

interface NoteHistory {
    past: string[];
    future: string[];
}

function readSavedActiveNoteId(): string | null {
    try {
        return localStorage.getItem(ACTIVE_NOTE_STORAGE_KEY);
    } catch {
        return null;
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

export function useNotes() {
    const [notes, setNotes] = useState<Note[]>([]);
    const [folders, setFolders] = useState<BackendProject[]>([]);
    const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
    const [drafts, setDrafts] = useState<Record<string, string>>({});
    const [histories, setHistories] = useState<Record<string, NoteHistory>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [rootProjectId, setRootProjectId] = useState<string | null>(null);

    const notesRef = useRef<Note[]>(notes);
    notesRef.current = notes;

    const foldersRef = useRef<BackendProject[]>(folders);
    foldersRef.current = folders;

    const rootProjectIdRef = useRef<string | null>(rootProjectId);
    rootProjectIdRef.current = rootProjectId;

    const draftsRef = useRef<Record<string, string>>(drafts);
    draftsRef.current = drafts;

    const historiesRef = useRef<Record<string, NoteHistory>>(histories);
    historiesRef.current = histories;

    const lastEditTimeByNoteRef = useRef<Record<string, number>>({});

    const clearError = () => setError(null);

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

    const fetchData = async (restoreInitial: boolean = false): Promise<Note[]> => {
        try {
            const [backendNotes, backendProjects] = await Promise.all([
                notesApi.getAll(),
                projectsApi.getAll(),
            ]);

            const uniqueProjectsMap = new Map<string, BackendProject>();
            backendProjects.forEach((p) => {
                if (!uniqueProjectsMap.has(p.title)) uniqueProjectsMap.set(p.title, p);
            });
            let currentProjects = Array.from(uniqueProjectsMap.values());

            let rootFolder = currentProjects.find((p) => p.title === ROOT_FOLDER_NAME);
            if (!rootFolder) {
                try {
                    await projectsApi.create(DEFAULT_WORKSPACE_ID, ROOT_FOLDER_NAME);
                    currentProjects = await projectsApi.getAll();
                    rootFolder = currentProjects.find((p) => p.title === ROOT_FOLDER_NAME);
                } catch {
                    console.warn('Не удалось создать root');
                }
            }

            setRootProjectId(rootFolder?.id || null);
            setFolders(currentProjects);

            const mappedNotes: Note[] = backendNotes
                .filter((n) => n.title || n.text)
                .map((n) => ({
                    id: n.id,
                    title: n.title || 'Без названия',
                    content: n.text || '',
                    folder: currentProjects.find((p) => p.id === n.projectId)?.title || ROOT_FOLDER_NAME,
                }));

            if (restoreInitial) {
                const pendingDrafts = readPendingDrafts();
                for (const [draftId, draftContent] of Object.entries(pendingDrafts)) {
                    const noteIndex = mappedNotes.findIndex((n) => n.id === draftId);
                    if (noteIndex === -1 || mappedNotes[noteIndex].content === draftContent) {
                        clearPendingDraft(draftId);
                        continue;
                    }

                    const noteToSync = mappedNotes[noteIndex];
                    mappedNotes[noteIndex] = { ...noteToSync, content: draftContent };

                    const targetFolder = currentProjects.find((p) => p.title === noteToSync.folder);
                    const projectId = targetFolder?.id || rootFolder?.id;

                    if (projectId) {
                        void notesApi
                            .update(noteToSync.id, projectId, noteToSync.title, draftContent)
                            .then(() => clearPendingDraft(noteToSync.id))
                            .catch((err) => console.error('Ошибка синхронизации черновика:', err));
                    }
                }
            }

            setNotes(mappedNotes);

            if (restoreInitial && mappedNotes.length > 0 && !activeNoteId) {
                const savedNoteId = readSavedActiveNoteId();
                const initialNote =
                    (savedNoteId ? mappedNotes.find((n) => n.id === savedNoteId) : undefined) ||
                    mappedNotes[0];

                setActiveNoteId(initialNote.id);
            }

            return mappedNotes;
        } catch (err) {
            console.error('Ошибка загрузки данных:', err);
            setError('Не удалось загрузить заметки с сервера.');
            return [];
        }
    };

    useEffect(() => {
        fetchData(true).finally(() => setIsLoading(false));
    }, []);

    useEffect(() => {
        if (isLoading) return;
        try {
            if (activeNoteId) {
                localStorage.setItem(ACTIVE_NOTE_STORAGE_KEY, activeNoteId);
            } else {
                localStorage.removeItem(ACTIVE_NOTE_STORAGE_KEY);
            }
        } catch {
            // игнорируем ошибки доступа к localStorage
        }
    }, [activeNoteId, isLoading]);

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
            const folderName = existingNote ? existingNote.folder : ROOT_FOLDER_NAME;
            const title = noteTitle || (existingNote ? existingNote.title : 'Новая заметка');
            const finalText =
                textToSave !== undefined
                    ? textToSave
                    : draftsRef.current[id] ?? existingNote?.content ?? '';

            const targetFolder = foldersRef.current.find((f) => f.title === folderName);
            const projectId = targetFolder ? targetFolder.id : rootProjectIdRef.current;
            if (!projectId) return false;

            if (options?.keepalive) {
                savePendingDraft(id, finalText);
            }

            try {
                await notesApi.update(id, projectId, title, finalText, options);
                clearPendingDraft(id);
                setNotes((prev) =>
                    prev.map((n) => (n.id === id ? { ...n, content: finalText, title } : n))
                );
                if (draftsRef.current[id] === finalText) {
                    const nextDrafts = { ...draftsRef.current };
                    delete nextDrafts[id];
                    draftsRef.current = nextDrafts;
                    setDrafts(nextDrafts);
                }
                return true;
            } catch (err) {
                console.error('Ошибка сохранения:', err);
                if (!options?.keepalive) {
                    setError('Не удалось сохранить заметку.');
                }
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

    const createNote = async (
        title: string,
        folderName: string = ROOT_FOLDER_NAME,
        initialText: string = '',
        options?: { select?: boolean }
    ): Promise<Note | null> => {
        if (!title.trim()) return null;
        const targetFolder = foldersRef.current.find((f) => f.title === folderName);
        const projectId = targetFolder ? targetFolder.id : rootProjectIdRef.current;
        if (!projectId) return null;

        if (options?.select && activeNoteId) {
            await flushNoteSave(activeNoteId);
        }

        const existingIds = new Set(notesRef.current.map((n) => n.id));

        try {
            await notesApi.create(projectId, title, initialText);
            const updatedNotes = await fetchData();
            const createdNote =
                updatedNotes.find((n) => !existingIds.has(n.id)) ||
                updatedNotes.find((n) => n.title === title && n.folder === folderName) ||
                null;

            if (createdNote && options?.select) {
                setActiveNoteId(createdNote.id);
            }

            return createdNote;
        } catch (err) {
            console.error('Ошибка создания заметки:', err);
            setError('Не удалось создать заметку.');
            return null;
        }
    };

    const createFolder = async (folderName: string) => {
        if (!folderName.trim() || foldersRef.current.some((f) => f.title === folderName)) return;
        try {
            await projectsApi.create(DEFAULT_WORKSPACE_ID, folderName);
            await fetchData();
        } catch (err) {
            console.error('Ошибка создания папки:', err);
            setError('Не удалось создать папку.');
        }
    };

    const deleteNote = async (id: string) => {
        cancelNoteAutoSave(id);
        clearPendingDraft(id);

        try {
            await notesApi.delete(id);
            const remainingNotes = notesRef.current.filter((n) => n.id !== id);
            setNotes(remainingNotes);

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
                const nextNote = remainingNotes[0] || null;
                setActiveNoteId(nextNote?.id ?? null);
            }
        } catch (err) {
            console.error('Ошибка удаления:', err);
            setError('Не удалось удалить заметку.');
        }
    };

    const selectNote = (note: Note) => {
        if (note.id === activeNoteId) return;

        if (activeNoteId) {
            void flushNoteSave(activeNoteId);
        }

        setActiveNoteId(note.id);
    };

    const moveNote = async (id: string, targetFolderName: string): Promise<boolean> => {
        const note = notesRef.current.find((n) => n.id === id);
        if (!note || note.folder === targetFolderName) return false;

        const targetFolder = foldersRef.current.find((f) => f.title === targetFolderName);
        const projectId = targetFolder
            ? targetFolder.id
            : targetFolderName === ROOT_FOLDER_NAME
                ? rootProjectIdRef.current
                : null;
        if (!projectId) return false;

        const previousFolder = note.folder;
        const textToPersist = draftsRef.current[id] ?? note.content;

        cancelNoteAutoSave(id);

        setNotes((prev) =>
            prev.map((n) =>
                n.id === id ? { ...n, folder: targetFolderName, content: textToPersist } : n
            )
        );

        try {
            await notesApi.update(id, projectId, note.title, textToPersist);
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
            setNotes((prev) =>
                prev.map((n) => (n.id === id ? { ...n, folder: previousFolder } : n))
            );
            setError('Не удалось переместить заметку.');
            return false;
        }
    };

    const renameFolder = async (oldName: string, newName: string) => {
        const folder = foldersRef.current.find((f) => f.title === oldName);
        if (!folder || !newName.trim()) return;
        try {
            await projectsApi.update(folder.id, DEFAULT_WORKSPACE_ID, newName);
            await fetchData();
        } catch (err) {
            console.error('Ошибка переименования папки:', err);
            setError('Не удалось переименовать папку.');
        }
    };

    const renameNote = async (id: string, newTitle: string) => {
        const note = notesRef.current.find((n) => n.id === id);
        if (!note || !newTitle.trim()) return;

        const targetFolder = foldersRef.current.find((f) => f.title === note.folder);
        const projectId = targetFolder ? targetFolder.id : rootProjectIdRef.current;
        if (!projectId) return;

        const textToPersist = draftsRef.current[id] ?? note.content;
        cancelNoteAutoSave(id);

        try {
            await notesApi.update(id, projectId, newTitle, textToPersist);
            clearPendingDraft(id);
            setNotes((prev) =>
                prev.map((n) => (n.id === id ? { ...n, title: newTitle, content: textToPersist } : n))
            );
            if (draftsRef.current[id] === textToPersist) {
                const nextDrafts = { ...draftsRef.current };
                delete nextDrafts[id];
                draftsRef.current = nextDrafts;
                setDrafts(nextDrafts);
            }
        } catch (err) {
            console.error('Ошибка переименования заметки:', err);
            setError('Не удалось переименовать заметку.');
        }
    };

    const deleteFolder = async (folderName: string) => {
        const folder = foldersRef.current.find((f) => f.title === folderName);
        if (!folder) return;

        notesRef.current
            .filter((n) => n.folder === folderName)
            .forEach((n) => {
                cancelNoteAutoSave(n.id);
                clearPendingDraft(n.id);
            });

        try {
            await projectsApi.delete(folder.id);
            const updatedNotes = await fetchData();
            if (activeNoteId && !updatedNotes.some((n) => n.id === activeNoteId)) {
                const nextNote = updatedNotes[0] || null;
                setActiveNoteId(nextNote?.id ?? null);
            }
        } catch (err) {
            console.error('Ошибка удаления папки:', err);
            setError('Не удалось удалить папку.');
        }
    };

    const folderNames = folders.map((f) => f.title);

    return {
        notes,
        folders: folderNames,
        activeNoteId,
        activeNote,
        content,
        setContent,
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
        // Мульти-заметочные методы для Split View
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
        // Операции с заметками и папками
        selectNote,
        createNote,
        deleteNote,
        moveNote,
        saveContent,
        createFolder,
        renameNote,
        renameFolder,
        deleteFolder,
        isLoading,
        error,
        clearError,
        fetchData,
        setActiveNoteId,
    };
}