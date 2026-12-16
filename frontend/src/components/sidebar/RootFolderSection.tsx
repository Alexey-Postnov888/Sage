import { Folder } from 'lucide-react';
import { ROOT_FOLDER_NAME } from '../../api/constants';
import type { FolderDropHandlers } from '../../hooks/useNoteDragAndDrop';
import type { MenuContext, Note } from '../../types';
import { NewItemInput } from './NewItemInput';
import { NoteItem } from './NoteItem';

interface RootFolderSectionProps {
    notes: Note[];
    activeNoteId: string | null;
    isCreatingNote: boolean;
    renamingNoteId: string | null;
    draggedNoteId: string | null;
    isDropTarget: boolean;
    dropHandlers: FolderDropHandlers;
    onSaveNewNote: (title: string, folder: string) => void;
    onCancelCreateNote: () => void;
    onSelectNote: (note: Note, newTab?: boolean) => void;
    onStartRenameNote: (id: string) => void;
    onCancelRenameNote: () => void;
    onRenameNote: (id: string, newTitle: string) => void;
    onContextMenu: (e: React.MouseEvent, context: MenuContext) => void;
    onNoteDragStart: (e: React.DragEvent, noteId: string) => void;
    onNoteDragEnd: () => void;
}

export function RootFolderSection({
                                      notes,
                                      activeNoteId,
                                      isCreatingNote,
                                      renamingNoteId,
                                      draggedNoteId,
                                      isDropTarget,
                                      dropHandlers,
                                      onSaveNewNote,
                                      onCancelCreateNote,
                                      onSelectNote,
                                      onStartRenameNote,
                                      onCancelRenameNote,
                                      onRenameNote,
                                      onContextMenu,
                                      onNoteDragStart,
                                      onNoteDragEnd,
                                  }: RootFolderSectionProps) {
    return (
        <div
            {...dropHandlers}
            className={`mb-4 rounded-md p-0.5 transition-colors ${
                isDropTarget ? 'bg-blue-500/10 ring-1 ring-blue-500/40' : ''
            }`}
        >
            <div className="flex items-center gap-1.5 p-1.5 text-gray-500 select-none">
                <Folder size={14} className={isDropTarget ? 'text-blue-400' : 'text-gray-600'} />
                <span className={`text-xs font-medium tracking-wider ${isDropTarget ? 'text-blue-300' : ''}`}>
                    {ROOT_FOLDER_NAME}
                </span>
            </div>
            <div className="ml-4 mt-1 space-y-0.5">
                {isCreatingNote && (
                    <NewItemInput
                        type="note"
                        onSave={(name) => onSaveNewNote(name, ROOT_FOLDER_NAME)}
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
        </div>
    );
}