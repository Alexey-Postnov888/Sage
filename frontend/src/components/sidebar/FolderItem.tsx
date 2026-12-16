import { useEffect, useRef, useState } from 'react';
import { Folder, ChevronDown, ChevronRight } from 'lucide-react';
import { NoteItem } from './NoteItem';
import { NewItemInput } from './NewItemInput';
import type { MenuContext, Note } from '../../types';

interface FolderItemProps {
    folder: string;
    notes: Note[];
    activeNoteId: string | null;
    isRenaming: boolean;
    renamingNoteId: string | null;
    onStartRenameFolder: () => void;
    onCancelRenameFolder: () => void;
    onRenameFolder: (oldName: string, newName: string) => void;
    onSelectNote: (note: Note) => void;
    onStartRenameNote: (id: string) => void;
    onCancelRenameNote: () => void;
    onRenameNote: (id: string, newTitle: string) => void;
    onCreateNote: (title: string, folder: string) => void;
    onContextMenu: (e: React.MouseEvent, context: MenuContext) => void;
    isCreatingNoteHere: boolean;
    onCancelCreateNote: () => void;
}

export function FolderItem({
                               folder,
                               notes,
                               activeNoteId,
                               isRenaming,
                               renamingNoteId,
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
                           }: FolderItemProps) {
    const [isExpanded, setIsExpanded] = useState(true);
    const [editValue, setEditValue] = useState(folder);
    const isSubmittedRef = useRef(false);

    useEffect(() => {
        if (isCreatingNoteHere) setIsExpanded(true);
    }, [isCreatingNoteHere]);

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

    return (
        <div className="mb-2">
            <div
                className="flex items-center gap-1.5 p-1.5 text-gray-500 hover:text-gray-300 cursor-pointer select-none rounded transition-colors"
                onClick={() => !isRenaming && setIsExpanded(!isExpanded)}
                onContextMenu={(e) => onContextMenu(e, { type: 'folder', name: folder, x: e.clientX, y: e.clientY })}
                onDoubleClick={onStartRenameFolder}
            >
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <Folder size={14} className="text-gray-600 shrink-0" />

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
                    <span className="text-xs font-medium tracking-wider truncate">{folder}</span>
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
                            onClick={() => onSelectNote(note)}
                            onContextMenu={(e) => onContextMenu(e, { type: 'note', id: note.id, x: e.clientX, y: e.clientY })}
                            onStartRename={() => onStartRenameNote(note.id)}
                            onRename={(newTitle) => onRenameNote(note.id, newTitle)}
                            onCancelRename={onCancelRenameNote}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}