import { useState, useEffect } from 'react';
import type { Note } from '../types';
import { DEFAULT_WORKSPACE_ID, ROOT_FOLDER_NAME } from '../api/constants';
import { notesApi, projectsApi, type BackendProject } from '../api/contentService';

export function useNotes() {
    const [notes, setNotes] = useState<Note[]>([]);
    const [folders, setFolders] = useState<BackendProject[]>([]);
    const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
    const [content, setContent] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [rootProjectId, setRootProjectId] = useState<string | null>(null);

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
            }

            return mappedNotes;
        } catch (error) {
            console.error('Ошибка загрузки данных:', error);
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
            }

            return createdNote;
        } catch (e) {
            console.error('Ошибка создания заметки:', e);
            return null;
        }
    };

    const createFolder = async (folderName: string) => {
        if (!folderName.trim() || folders.some((f) => f.title === folderName)) return;
        try {
            await projectsApi.create(DEFAULT_WORKSPACE_ID, folderName);
            await fetchData();
        } catch (e) {
            console.error('Ошибка создания папки:', e);
        }
    };

    const deleteNote = async (id: string) => {
        try {
            await notesApi.delete(id);
            setNotes((prev) => prev.filter((n) => n.id !== id));
            if (activeNoteId === id) {
                setActiveNoteId(null);
                setContent('');
            }
        } catch (e) {
            console.error('Ошибка удаления:', e);
        }
    };

    const saveContent = async (targetNoteId?: string, textToSave?: string, noteTitle?: string) => {
        const id = targetNoteId || activeNoteId;
        if (!id) return;

        const existingNote = notes.find((n) => n.id === id);
        const folderName = existingNote ? existingNote.folder : ROOT_FOLDER_NAME;
        const title = noteTitle || (existingNote ? existingNote.title : 'Новая заметка');
        const finalText = textToSave !== undefined ? textToSave : content;

        try {
            const targetFolder = folders.find((f) => f.title === folderName);
            const projectId = targetFolder ? targetFolder.id : rootProjectId;

            if (projectId) {
                await notesApi.update(id, projectId, title, finalText);
                setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, content: finalText, title } : n)));
            }
        } catch (e) {
            console.error('Ошибка сохранения:', e);
            alert('Не удалось сохранить заметку');
        }
    };

    const selectNote = (note: Note) => {
        setActiveNoteId(note.id);
        setContent(note.content);
    };

    const renameFolder = async (oldName: string, newName: string) => {
        const folder = folders.find((f) => f.title === oldName);
        if (!folder || !newName.trim()) return;
        try {
            await projectsApi.update(folder.id, DEFAULT_WORKSPACE_ID, newName);
            await fetchData();
        } catch (e) {
            console.error('Ошибка переименования папки:', e);
        }
    };

    const renameNote = async (id: string, newTitle: string) => {
        const note = notes.find((n) => n.id === id);
        if (!note || !newTitle.trim()) return;

        try {
            const targetFolder = folders.find((f) => f.title === note.folder);
            const projectId = targetFolder ? targetFolder.id : rootProjectId;

            if (projectId) {
                await notesApi.update(id, projectId, newTitle, note.content);
                await fetchData();
            }
        } catch (e) {
            console.error('Ошибка переименования заметки:', e);
        }
    };

    const deleteFolder = async (folderName: string) => {
        const folder = folders.find((f) => f.title === folderName);
        if (!folder) return;

        try {
            await projectsApi.delete(folder.id);
            await fetchData();
        } catch (e) {
            console.error('Ошибка удаления папки:', e);
            alert('Не удалось удалить папку');
        }
    };

    const copyNote = () => {};
    const pasteNote = () => {};

    const folderNames = folders.map((f) => f.title);

    return {
        notes,
        folders: folderNames,
        activeNoteId,
        activeNote,
        content,
        setContent,
        selectNote,
        createNote,
        deleteNote,
        saveContent,
        createFolder,
        renameNote,
        renameFolder,
        deleteFolder,
        copyNote,
        pasteNote,
        isLoading,
        fetchData,
        setActiveNoteId,
    };
}