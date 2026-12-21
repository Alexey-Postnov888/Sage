import { useEffect, useRef, useState } from 'react';
import { Folder, ChevronDown, ChevronRight } from 'lucide-react';
import { NoteItem } from './NoteItem';
import { NewItemInput } from './NewItemInput';
import type { FolderDropHandlers } from '../../hooks/useNoteDragAndDrop';
import type { MenuContext, Note } from '../../types';

interface FolderItemProps {
    folder: string;
    notes: Note[];
    activeNoteId: string | null;
    isRenaming: boolean;
    renamingNoteId: string | null;
    draggedNoteId: string | null;
    isDropTarget: boolean;
    dropHandlers: FolderDropHandlers;
    onStartRenameFolder: () => void;
    onCancelRenameFolder: () => void;
    onRenameFolder: (oldName: string, newName: string) => void;
    onSelectNote: (note: Note, newTab?: boolean) => void;
    onStartRenameNote: (id: string) => void;
    onCancelRenameNote: () => void;
    onRenameNote: (id: string, newTitle: string) => void;
    onCreateNote: (title: string, folder: string) => void;
    onContextMenu: (e: React.MouseEvent, context: MenuContext) => void;
    isCreatingNoteHere: boolean;
    onCancelCreateNote: () => void;
    onNoteDragStart: (e: React.DragEvent, noteId: string) => void;
    onNoteDragEnd: () => void;
}

export function FolderItem({
                               folder,
                               notes,
                               activeNoteId,
                               isRenaming,
                               renamingNoteId,
                               draggedNoteId,
                               isDropTarget,
                               dropHandlers,
                               onStartRenameFolder,
                               onCancelRenameFolder,
                               onRenameFolder,
                               onSelectNote,
                               onStartRenameNote,
                               onCancelRenameNote,
                               onRenameNote,
                               onCreateNote,
                               onContextMenu,
                               isCreatingNoteHere,
                               onCancelCreateNote,
                               onNoteDragStart,
                               onNoteDragEnd,
                           }: FolderItemProps) {
    const [isExpanded, setIsExpanded] = useState(true);
    const [editValue, setEditValue] = useState(folder);
    const isSubmittedRef = useRef(false);

    useEffect(() => {
        if (isCreatingNoteHere) setIsExpanded(true);
    }, [isCreatingNoteHere]);

    useEffect(() => {
        if (!isDropTarget || isExpanded) return;
        const timer = window.setTimeout(() => setIsExpanded(true), 450);
        return () => window.clearTimeout(timer);
    }, [isDropTarget, isExpanded]);

    useEffect(() => {
        setEditValue(folder);
        if (isRenaming) {
            isSubmittedRef.current = false;
        }
    }, [folder, isRenaming]);

    const handleCommitFolderName = () => {
        if (isSubmittedRef.current) return;
        isSubmittedRef.current = true;

        const trimmed = editValue.trim();
        if (trimmed && trimmed !== folder) {
            onRenameFolder(folder, trimmed);
        } else {
            setEditValue(folder);
        }
        onCancelRenameFolder();
    };

    const handleCancelFolderName = () => {
        if (isSubmittedRef.current) return;
        isSubmittedRef.current = true;
        setEditValue(folder);
        onCancelRenameFolder();
    };

    const handleDrop = (e: React.DragEvent) => {
        setIsExpanded(true);
        dropHandlers.onDrop(e);
    };

    return (
        <div
            onDragOver={dropHandlers.onDragOver}
            onDragLeave={dropHandlers.onDragLeave}
            onDrop={handleDrop}
            className={`mb-2 rounded-md p-0.5 transition-colors ${
                isDropTarget ? 'bg-blue-500/10 ring-1 ring-blue-500/40' : ''
            }`}
        >
            <div
                className="flex items-center gap-1.5 p-1.5 text-gray-500 hover:text-gray-300 cursor-pointer select-none rounded transition-colors"
                onClick={() => !isRenaming && setIsExpanded(!isExpanded)}
                onContextMenu={(e) => onContextMenu(e, { type: 'folder', name: folder, x: e.clientX, y: e.clientY })}
                onDoubleClick={onStartRenameFolder}
            >
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <Folder size={14} className={`shrink-0 ${isDropTarget ? 'text-blue-400' : 'text-gray-600'}`} />

                {isRenaming ? (
                    <input
                        autoFocus
                        value={editValue}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setEditValue(e.target.value)}
                        onFocus={(e) => {
                            isSubmittedRef.current = false;
                            e.currentTarget.select();
                        }}
                        onBlur={handleCommitFolderName}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                handleCommitFolderName();
                            } else if (e.key === 'Escape') {
                                e.preventDefault();
                                handleCancelFolderName();
                            }
                        }}
                        className="bg-[#121212] border border-gray-600 text-gray-200 text-xs px-1 py-0.5 rounded outline-none w-full"
                    />
                ) : (
                    <span className={`text-xs font-medium tracking-wider truncate ${isDropTarget ? 'text-blue-300' : ''}`}>
                        {folder}
                    </span>
                )}
            </div>

            {isExpanded && (
                <div className="ml-4 mt-1 space-y-0.5">
                    {isCreatingNoteHere && (
                        <NewItemInput
                            type="note"
                            onSave={(name) => onCreateNote(name, folder)}
                            onCancel={onCancelCreateNote}
                        />
                    )}
                    {notes.map((note) => (
                        <NoteItem
                            key={note.id}
                            title={note.title}
                            isActive={note.id === activeNoteId}
                            isRenaming={note.id === renamingNoteId}
                            isDragging={note.id === draggedNoteId}
                            onClick={(e) => onSelectNote(note, e.ctrlKey || e.metaKey)}
                            onMiddleClick={() => onSelectNote(note, true)}
                            onContextMenu={(e) => onContextMenu(e, { type: 'note', id: note.id, x: e.clientX, y: e.clientY })}
                            onStartRename={() => onStartRenameNote(note.id)}
                            onRename={(newTitle) => onRenameNote(note.id, newTitle)}
                            onCancelRename={onCancelRenameNote}
                            onDragStart={(e) => onNoteDragStart(e, note.id)}
                            onDragEnd={onNoteDragEnd}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}