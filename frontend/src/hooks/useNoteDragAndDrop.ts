import { useState, type DragEvent } from 'react';
import type { Note } from '../types';

export const NOTE_DRAG_MIME = 'application/x-sage-note-id';

export interface FolderDropHandlers {
    onDragOver: (e: DragEvent) => void;
    onDragLeave: (e: DragEvent) => void;
    onDrop: (e: DragEvent) => void;
}

interface UseNoteDragAndDropProps {
    notes: Note[];
    onMoveNote: (noteId: string, targetFolder: string) => void;
}

export function useNoteDragAndDrop({ notes, onMoveNote }: UseNoteDragAndDropProps) {
    const [draggedNoteId, setDraggedNoteId] = useState<string | null>(null);
    const [dropTargetFolder, setDropTargetFolder] = useState<string | null>(null);

    const draggedNote = draggedNoteId ? notes.find((n) => n.id === draggedNoteId) ?? null : null;

    const handleNoteDragStart = (e: DragEvent, noteId: string) => {
        e.dataTransfer.setData(NOTE_DRAG_MIME, noteId);
        e.dataTransfer.effectAllowed = 'copyMove';
        setDraggedNoteId(noteId);
    };

    const handleNoteDragEnd = () => {
        setDraggedNoteId(null);
        setDropTargetFolder(null);
    };

    const getFolderDropHandlers = (folderName: string): FolderDropHandlers => ({
        onDragOver: (e: DragEvent) => {
            if (!draggedNote || !Array.from(e.dataTransfer.types).includes(NOTE_DRAG_MIME)) {
                return;
            }

            if (draggedNote.folder === folderName) {
                if (dropTargetFolder === folderName) {
                    setDropTargetFolder(null);
                }
                return;
            }

            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = 'move';

            if (dropTargetFolder !== folderName) {
                setDropTargetFolder(folderName);
            }
        },

        onDragLeave: (e: DragEvent) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDropTargetFolder((prev) => (prev === folderName ? null : prev));
            }
        },

        onDrop: (e: DragEvent) => {
            const noteId = e.dataTransfer.getData(NOTE_DRAG_MIME) || draggedNoteId;
            if (!noteId) return;

            e.preventDefault();
            e.stopPropagation();

            const note = notes.find((n) => n.id === noteId);
            setDraggedNoteId(null);
            setDropTargetFolder(null);

            if (note && note.folder !== folderName) {
                onMoveNote(noteId, folderName);
            }
        },
    });

    return {
        draggedNoteId,
        dropTargetFolder,
        handleNoteDragStart,
        handleNoteDragEnd,
        getFolderDropHandlers,
    };
}