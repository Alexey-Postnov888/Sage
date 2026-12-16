import { useState, useEffect, useRef } from 'react';
import type { Note } from '../types';
import { DEFAULT_WORKSPACE_ID, ROOT_FOLDER_NAME } from '../api/constants';
import { notesApi, projectsApi, type BackendProject } from '../api/contentService';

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

    const fetchData = async (selectFirst: boolean = false): Promise<Note[]> => {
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

            setNotes(mappedNotes);

            if (selectFirst && mappedNotes.length > 0 && !activeNoteId) {
                setActiveNoteId(mappedNotes[0].id);
                setContent(mappedNotes[0].content);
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

    const activeNote = notes.find((n) => n.id === activeNoteId) || null;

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
        try {
            await notesApi.delete(id);
            setNotes((prev) => prev.filter((n) => n.id !== id));
            if (activeNoteId === id) {
                setActiveNoteId(null);
                setContent('');
                resetHistory();
            }
        } catch (err) {
            console.error('Ошибка удаления:', err);
            setError('Не удалось удалить заметку.');
        }
    };

    const saveContent = async (
        targetNoteId?: string,
        textToSave?: string,
        noteTitle?: string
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

        try {
            await notesApi.update(id, projectId, title, finalText);
            setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, content: finalText, title } : n)));
            return true;
        } catch (err) {
            console.error('Ошибка сохранения:', err);
            setError('Не удалось сохранить заметку.');
            return false;
        }
    };

    const selectNote = (note: Note) => {
        setActiveNoteId(note.id);
        setContent(note.content);
        resetHistory();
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

        try {
            await notesApi.update(id, projectId, newTitle, note.content);
            await fetchData();
        } catch (err) {
            console.error('Ошибка переименования заметки:', err);
            setError('Не удалось переименовать заметку.');
        }
    };

    const deleteFolder = async (folderName: string) => {
        const folder = folders.find((f) => f.title === folderName);
        if (!folder) return;

        try {
            await projectsApi.delete(folder.id);
            const updatedNotes = await fetchData();
            if (activeNoteId && !updatedNotes.some((n) => n.id === activeNoteId)) {
                setActiveNoteId(null);
                setContent('');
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
        selectNote,
        createNote,
        deleteNote,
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