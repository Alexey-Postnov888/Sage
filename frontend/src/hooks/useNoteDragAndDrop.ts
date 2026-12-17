import { useState, type DragEvent } from 'react';
import type { Folder, Note } from '../types';
import { isDescendantFolder } from '../utils/folderTree';

export const NOTE_DRAG_MIME = 'application/x-sage-note-id';
export const FOLDER_DRAG_MIME = 'application/x-sage-folder-id';

export interface FolderDropHandlers {
    onDragOver: (e: DragEvent) => void;
    onDragLeave: (e: DragEvent) => void;
    onDrop: (e: DragEvent) => void;
}

interface UseNoteDragAndDropProps {
    notes: Note[];
    folders: Folder[];
    onMoveNote: (noteId: string, targetFolderId: string) => void;
    onMoveFolder: (folderId: string, targetParentId: string | null) => void;
}

export function useNoteDragAndDrop({
                                       notes,
                                       folders,
                                       onMoveNote,
                                       onMoveFolder,
                                   }: UseNoteDragAndDropProps) {
    const [draggedNoteId, setDraggedNoteId] = useState<string | null>(null);
    const [draggedFolderId, setDraggedFolderId] = useState<string | null>(null);
    const [dropTargetFolderId, setDropTargetFolderId] = useState<string | null>(null);
    const [isRootDropTarget, setIsRootDropTarget] = useState(false);

    const draggedNote = draggedNoteId ? notes.find((n) => n.id === draggedNoteId) ?? null : null;
    const draggedFolder = draggedFolderId
        ? folders.find((f) => f.id === draggedFolderId) ?? null
        : null;

    const handleNoteDragStart = (e: DragEvent, noteId: string) => {
        e.stopPropagation();
        e.dataTransfer.setData(NOTE_DRAG_MIME, noteId);
        e.dataTransfer.effectAllowed = 'copyMove';
        setDraggedNoteId(noteId);
    };

    const handleNoteDragEnd = () => {
        setDraggedNoteId(null);
        setDropTargetFolderId(null);
    };

    const handleFolderDragStart = (e: DragEvent, folderId: string) => {
        e.stopPropagation();
        e.dataTransfer.setData(FOLDER_DRAG_MIME, folderId);
        e.dataTransfer.effectAllowed = 'move';
        setDraggedFolderId(folderId);
    };

    const handleFolderDragEnd = () => {
        setDraggedFolderId(null);
        setDropTargetFolderId(null);
        setIsRootDropTarget(false);
    };

    const getFolderDropHandlers = (folderId: string): FolderDropHandlers => ({
        onDragOver: (e: DragEvent) => {
            const types = Array.from(e.dataTransfer.types);

            if (draggedNote && types.includes(NOTE_DRAG_MIME)) {
                if (draggedNote.folderId === folderId) {
                    if (dropTargetFolderId === folderId) setDropTargetFolderId(null);
                    return;
                }

                e.preventDefault();
                e.stopPropagation();
                e.dataTransfer.dropEffect = 'move';
                if (dropTargetFolderId !== folderId) setDropTargetFolderId(folderId);
                return;
            }

            if (draggedFolder && types.includes(FOLDER_DRAG_MIME)) {
                if (
                    draggedFolder.id === folderId ||
                    draggedFolder.parentId === folderId ||
                    isDescendantFolder(folders, draggedFolder.id, folderId)
                ) {
                    return;
                }

                e.preventDefault();
                e.stopPropagation();
                e.dataTransfer.dropEffect = 'move';
                if (dropTargetFolderId !== folderId) setDropTargetFolderId(folderId);
            }
        },

        onDragLeave: (e: DragEvent) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDropTargetFolderId((prev) => (prev === folderId ? null : prev));
            }
        },

        onDrop: (e: DragEvent) => {
            const noteId = e.dataTransfer.getData(NOTE_DRAG_MIME) || draggedNoteId;
            if (noteId) {
                e.preventDefault();
                e.stopPropagation();

                const note = notes.find((n) => n.id === noteId);
                setDraggedNoteId(null);
                setDropTargetFolderId(null);

                if (note && note.folderId !== folderId) {
                    onMoveNote(noteId, folderId);
                }
                return;
            }

            const movedFolderId = e.dataTransfer.getData(FOLDER_DRAG_MIME) || draggedFolderId;
            if (movedFolderId) {
                e.preventDefault();
                e.stopPropagation();

                const folder = folders.find((f) => f.id === movedFolderId);
                setDraggedFolderId(null);
                setDropTargetFolderId(null);
                setIsRootDropTarget(false);

                if (
                    folder &&
                    folder.id !== folderId &&
                    folder.parentId !== folderId &&
                    !isDescendantFolder(folders, folder.id, folderId)
                ) {
                    onMoveFolder(folder.id, folderId);
                }
            }
        },
    });

    const rootDropHandlers: FolderDropHandlers = {
        onDragOver: (e: DragEvent) => {
            if (!draggedFolder || !draggedFolder.parentId) return;
            if (!Array.from(e.dataTransfer.types).includes(FOLDER_DRAG_MIME)) return;

            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = 'move';
            if (!isRootDropTarget) setIsRootDropTarget(true);
        },

        onDragLeave: (e: DragEvent) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setIsRootDropTarget(false);
            }
        },

        onDrop: (e: DragEvent) => {
            const movedFolderId = e.dataTransfer.getData(FOLDER_DRAG_MIME) || draggedFolderId;
            if (!movedFolderId) return;

            e.preventDefault();
            e.stopPropagation();

            const folder = folders.find((f) => f.id === movedFolderId);
            setDraggedFolderId(null);
            setDropTargetFolderId(null);
            setIsRootDropTarget(false);

            if (folder && folder.parentId !== null) {
                onMoveFolder(folder.id, null);
            }
        },
    };

    return {
        draggedNoteId,
        draggedFolderId,
        dropTargetFolderId,
        isRootDropTarget,
        handleNoteDragStart,
        handleNoteDragEnd,
        handleFolderDragStart,
        handleFolderDragEnd,
        getFolderDropHandlers,
        rootDropHandlers,
    };
}