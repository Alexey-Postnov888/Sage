import { useState, useEffect, useRef, useCallback } from 'react';
import type { Note } from '../types';
import { DEFAULT_WORKSPACE_ID, ROOT_FOLDER_NAME } from '../api/constants';
import { notesApi, projectsApi, type BackendProject } from '../api/contentService';
import { useAutoSave } from './useAutoSave';

const ACTIVE_NOTE_STORAGE_KEY = 'sage_active_note_id';
const PENDING_DRAFT_STORAGE_KEY = 'sage_pending_note_draft';

interface PendingNoteDraft {
    id: string;
    content: string;
}

function readSavedActiveNoteId(): string | null {
    try {
        return localStorage.getItem(ACTIVE_NOTE_STORAGE_KEY);
    } catch {
        return null;
    }
}

function readPendingDraft(): PendingNoteDraft | null {
    try {
        const raw = localStorage.getItem(PENDING_DRAFT_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<PendingNoteDraft>;
        if (typeof parsed.id === 'string' && typeof parsed.content === 'string') {
            return { id: parsed.id, content: parsed.content };
        }
        return null;
    } catch {
        return null;
    }
}

function savePendingDraft(id: string, content: string): void {
    try {
        localStorage.setItem(PENDING_DRAFT_STORAGE_KEY, JSON.stringify({ id, content }));
    } catch {
        // игнорируем ошибки доступа к localStorage
    }
}

function clearPendingDraft(id?: string): void {
    try {
        if (!id) {
            localStorage.removeItem(PENDING_DRAFT_STORAGE_KEY);
            return;
        }
        const current = readPendingDraft();
        if (current && current.id === id) {
            localStorage.removeItem(PENDING_DRAFT_STORAGE_KEY);
        }
    } catch {
        // игнорируем ошибки доступа к localStorage
    }
}

export function useNotes() {
    const [notes, setNotes] = useState<Note[]>([]);
    const [folders, setFolders] = useState<BackendProject[]>([]);
    const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
    const [content, setContent] = useState('');
    const [history, setHistory] = useState<{ past: string[]; future: string[] }>({ past: [], future: [] });
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [rootProjectId, setRootProjectId] = useState<string | null>(null);

    const lastEditTimeRef = useRef(0);

    const clearError = () => setError(null);

    const resetHistory = () => {
        setHistory({ past: [], future: [] });
        lastEditTimeRef.current = 0;
    };

    const updateContent = (nextContent: string, immediate: boolean = false) => {
        if (nextContent === content) return;

        const now = Date.now();
        const shouldPush = immediate || now - lastEditTimeRef.current > 400 || history.past.length === 0;

        if (shouldPush) {
            setHistory((prev) => ({
                past: [...prev.past.slice(-49), content],
                future: [],
            }));
        } else if (history.future.length > 0) {
            setHistory((prev) => ({ ...prev, future: [] }));
        }

        lastEditTimeRef.current = immediate ? 0 : now;
        setContent(nextContent);
    };

    const undo = () => {
        if (history.past.length === 0) return;
        const previous = history.past[history.past.length - 1];
        setHistory((prev) => ({
            past: prev.past.slice(0, -1),
            future: [content, ...prev.future.slice(0, 49)],
        }));
        lastEditTimeRef.current = 0;
        setContent(previous);
    };

    const redo = () => {
        if (history.future.length === 0) return;
        const next = history.future[0];
        setHistory((prev) => ({
            past: [...prev.past.slice(-49), content],
            future: prev.future.slice(1),
        }));
        lastEditTimeRef.current = 0;
        setContent(next);
    };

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
                const draft = readPendingDraft();
                if (draft) {
                    const noteIndex = mappedNotes.findIndex((n) => n.id === draft.id);
                    if (noteIndex === -1 || mappedNotes[noteIndex].content === draft.content) {
                        clearPendingDraft(draft.id);
                    } else {
                        const noteToSync = mappedNotes[noteIndex];
                        mappedNotes[noteIndex] = { ...noteToSync, content: draft.content };

                        const targetFolder = currentProjects.find((p) => p.title === noteToSync.folder);
                        const projectId = targetFolder?.id || rootFolder?.id;

                        if (projectId) {
                            void notesApi
                                .update(noteToSync.id, projectId, noteToSync.title, draft.content)
                                .then(() => clearPendingDraft(noteToSync.id))
                                .catch((err) => console.error('Ошибка синхронизации черновика:', err));
                        }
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
                setContent(initialNote.content);
                resetHistory();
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

    const saveContent = useCallback(
        async (
            targetNoteId?: string,
            textToSave?: string,
            noteTitle?: string,
            options?: { keepalive?: boolean }
        ): Promise<boolean> => {
            const id = targetNoteId || activeNoteId;
            if (!id) return false;

            const existingNote = notes.find((n) => n.id === id);
            const folderName = existingNote ? existingNote.folder : ROOT_FOLDER_NAME;
            const title = noteTitle || (existingNote ? existingNote.title : 'Новая заметка');
            const finalText = textToSave !== undefined ? textToSave : content;

            const targetFolder = folders.find((f) => f.title === folderName);
            const projectId = targetFolder ? targetFolder.id : rootProjectId;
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
                return true;
            } catch (err) {
                console.error('Ошибка сохранения:', err);
                if (!options?.keepalive) {
                    setError('Не удалось сохранить заметку.');
                }
                return false;
            }
        },
        [activeNoteId, content, folders, notes, rootProjectId]
    );

    const { saveStatus, isDirty, saveNow, flushSave, cancelAutoSave } = useAutoSave({
        noteId: activeNote?.id ?? null,
        title: activeNote?.title ?? null,
        content,
        savedContent: activeNote?.content ?? null,
        onSave: (id, text, title, options) => saveContent(id, text, title, options),
        intervalMs: 60_000,
    });

    const createNote = async (
        title: string,
        folderName: string = ROOT_FOLDER_NAME,
        initialText: string = '',
        options?: { select?: boolean }
    ): Promise<Note | null> => {
        if (!title.trim()) return null;
        const targetFolder = folders.find((f) => f.title === folderName);
        const projectId = targetFolder ? targetFolder.id : rootProjectId;
        if (!projectId) return null;

        if (options?.select) {
            await flushSave();
        }

        const existingIds = new Set(notes.map((n) => n.id));

        try {
            await notesApi.create(projectId, title, initialText);
            const updatedNotes = await fetchData();
            const createdNote =
                updatedNotes.find((n) => !existingIds.has(n.id)) ||
                updatedNotes.find((n) => n.title === title && n.folder === folderName) ||
                null;

            if (createdNote && options?.select) {
                setActiveNoteId(createdNote.id);
                setContent(createdNote.content);
                resetHistory();
            }

            return createdNote;
        } catch (err) {
            console.error('Ошибка создания заметки:', err);
            setError('Не удалось создать заметку.');
            return null;
        }
    };

    const createFolder = async (folderName: string) => {
        if (!folderName.trim() || folders.some((f) => f.title === folderName)) return;
        try {
            await projectsApi.create(DEFAULT_WORKSPACE_ID, folderName);
            await fetchData();
        } catch (err) {
            console.error('Ошибка создания папки:', err);
            setError('Не удалось создать папку.');
        }
    };

    const deleteNote = async (id: string) => {
        if (activeNoteId === id) {
            cancelAutoSave();
        }
        clearPendingDraft(id);

        try {
            await notesApi.delete(id);
            const remainingNotes = notes.filter((n) => n.id !== id);
            setNotes(remainingNotes);

            if (activeNoteId === id) {
                const nextNote = remainingNotes[0] || null;
                setActiveNoteId(nextNote?.id ?? null);
                setContent(nextNote?.content ?? '');
                resetHistory();
            }
        } catch (err) {
            console.error('Ошибка удаления:', err);
            setError('Не удалось удалить заметку.');
        }
    };

    const selectNote = (note: Note) => {
        if (note.id === activeNoteId) return;

        if (activeNote && isDirty) {
            const prevId = activeNote.id;
            const prevContent = content;
            setNotes((prev) =>
                prev.map((n) => (n.id === prevId ? { ...n, content: prevContent } : n))
            );
            void flushSave();
        }

        setActiveNoteId(note.id);
        setContent(note.content);
        resetHistory();
    };

    const moveNote = async (id: string, targetFolderName: string): Promise<boolean> => {
        const note = notes.find((n) => n.id === id);
        if (!note || note.folder === targetFolderName) return false;

        const targetFolder = folders.find((f) => f.title === targetFolderName);
        const projectId = targetFolder
            ? targetFolder.id
            : targetFolderName === ROOT_FOLDER_NAME
                ? rootProjectId
                : null;
        if (!projectId) return false;

        const previousFolder = note.folder;
        const textToPersist = id === activeNoteId ? content : note.content;

        if (id === activeNoteId) {
            cancelAutoSave();
        }

        setNotes((prev) =>
            prev.map((n) =>
                n.id === id ? { ...n, folder: targetFolderName, content: textToPersist } : n
            )
        );

        try {
            await notesApi.update(id, projectId, note.title, textToPersist);
            clearPendingDraft(id);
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
        const folder = folders.find((f) => f.title === oldName);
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
        const note = notes.find((n) => n.id === id);
        if (!note || !newTitle.trim()) return;

        const targetFolder = folders.find((f) => f.title === note.folder);
        const projectId = targetFolder ? targetFolder.id : rootProjectId;
        if (!projectId) return;

        const textToPersist = id === activeNoteId ? content : note.content;
        if (id === activeNoteId) {
            cancelAutoSave();
        }

        try {
            await notesApi.update(id, projectId, newTitle, textToPersist);
            clearPendingDraft(id);
            setNotes((prev) =>
                prev.map((n) => (n.id === id ? { ...n, title: newTitle, content: textToPersist } : n))
            );
        } catch (err) {
            console.error('Ошибка переименования заметки:', err);
            setError('Не удалось переименовать заметку.');
        }
    };

    const deleteFolder = async (folderName: string) => {
        const folder = folders.find((f) => f.title === folderName);
        if (!folder) return;

        if (activeNote?.folder === folderName) {
            cancelAutoSave();
        }

        try {
            await projectsApi.delete(folder.id);
            const updatedNotes = await fetchData();
            if (activeNoteId && !updatedNotes.some((n) => n.id === activeNoteId)) {
                const nextNote = updatedNotes[0] || null;
                setActiveNoteId(nextNote?.id ?? null);
                setContent(nextNote?.content ?? '');
                resetHistory();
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
        updateContent,
        undo,
        redo,
        canUndo: history.past.length > 0,
        canRedo: history.future.length > 0,
        saveStatus,
        isDirty,
        saveNow,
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