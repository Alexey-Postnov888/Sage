import { Plus, FolderPlus, Loader2 } from 'lucide-react';
import { FolderItem } from './FolderItem';
import { NewItemInput } from './NewItemInput';
import { RootFolderSection } from './RootFolderSection';
import { ROOT_FOLDER_NAME } from '../../api/constants';
import { useNoteDragAndDrop } from '../../hooks/useNoteDragAndDrop';
import type { MenuContext, Note } from '../../types';

interface SidebarProps {
    notes: Note[];
    folders: string[];
    activeNoteId: string | null;
    isLoading: boolean;
    isCreatingFolder: boolean;
    isCreatingNote: { folder: string } | null;
    renamingNoteId: string | null;
    renamingFolderName: string | null;
    onStartCreateNote: (folder?: string) => void;
    onCreateFolder: () => void;
    onSaveNewFolder: (name: string) => void;
    onCancelCreateFolder: () => void;
    onSaveNewNote: (title: string, folder: string) => void;
    onCancelCreateNote: () => void;
    onSelectNote: (note: Note, newTab?: boolean) => void;
    onMoveNote: (noteId: string, targetFolder: string) => void;
    onStartRenameNote: (id: string) => void;
    onCancelRenameNote: () => void;
    onRenameNote: (id: string, newTitle: string) => void;
    onStartRenameFolder: (name: string) => void;
    onCancelRenameFolder: () => void;
    onRenameFolder: (oldName: string, newName: string) => void;
    onContextMenu: (e: React.MouseEvent, context: MenuContext) => void;
}

export function Sidebar(props: SidebarProps) {
    const rootNotes = props.notes.filter((n) => n.folder === ROOT_FOLDER_NAME);
    const isCreatingRootNote = props.isCreatingNote?.folder === ROOT_FOLDER_NAME;
    const hasRootFolder = props.folders.includes(ROOT_FOLDER_NAME);

    const {
        draggedNoteId,
        dropTargetFolder,
        handleNoteDragStart,
        handleNoteDragEnd,
        getFolderDropHandlers,
    } = useNoteDragAndDrop({
        notes: props.notes,
        onMoveNote: props.onMoveNote,
    });

    return (
        <div className="w-60 shrink-0 bg-[#181818] border-r border-[#2a2a2a] flex flex-col h-full z-10">
            <div className="p-4 border-b border-[#2a2a2a] flex justify-between items-center bg-[#1e1e1e]">
                <h2 className="text-gray-200 font-medium text-sm tracking-wide flex items-center gap-2">
                    <span className="text-gray-500">✦</span> Sage
                </h2>
                <div className="flex items-center gap-1">
                    <button
                        onClick={props.onCreateFolder}
                        className="p-1 bg-transparent hover:bg-[#2a2a2a] text-gray-500 hover:text-gray-300 rounded transition-colors"
                        title="Создать папку"
                    >
                        <FolderPlus size={16} />
                    </button>
                    <button
                        onClick={() => props.onStartCreateNote(ROOT_FOLDER_NAME)}
                        className="p-1 bg-transparent hover:bg-[#2a2a2a] text-gray-500 hover:text-gray-300 rounded transition-colors"
                        title="Создать заметку (Alt+N)"
                    >
                        <Plus size={16} />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
                {props.isLoading ? (
                    <div className="flex items-center justify-center gap-2 text-gray-500 text-xs mt-8">
                        <Loader2 size={14} className="animate-spin" />
                        <span>Загрузка заметок...</span>
                    </div>
                ) : (
                    <>
                        {hasRootFolder && (
                            <RootFolderSection
                                notes={rootNotes}
                                activeNoteId={props.activeNoteId}
                                isCreatingNote={isCreatingRootNote}
                                renamingNoteId={props.renamingNoteId}
                                draggedNoteId={draggedNoteId}
                                isDropTarget={dropTargetFolder === ROOT_FOLDER_NAME}
                                dropHandlers={getFolderDropHandlers(ROOT_FOLDER_NAME)}
                                onSaveNewNote={props.onSaveNewNote}
                                onCancelCreateNote={props.onCancelCreateNote}
                                onSelectNote={props.onSelectNote}
                                onStartRenameNote={props.onStartRenameNote}
                                onCancelRenameNote={props.onCancelRenameNote}
                                onRenameNote={props.onRenameNote}
                                onContextMenu={props.onContextMenu}
                                onNoteDragStart={handleNoteDragStart}
                                onNoteDragEnd={handleNoteDragEnd}
                            />
                        )}

                        {props.isCreatingFolder && (
                            <NewItemInput
                                type="folder"
                                onSave={props.onSaveNewFolder}
                                onCancel={props.onCancelCreateFolder}
                            />
                        )}

                        {props.folders
                            .filter((f) => f !== ROOT_FOLDER_NAME)
                            .map((folder) => (
                                <FolderItem
                                    key={folder}
                                    folder={folder}
                                    notes={props.notes.filter((n) => n.folder === folder)}
                                    activeNoteId={props.activeNoteId}
                                    isRenaming={folder === props.renamingFolderName}
                                    renamingNoteId={props.renamingNoteId}
                                    draggedNoteId={draggedNoteId}
                                    isDropTarget={dropTargetFolder === folder}
                                    dropHandlers={getFolderDropHandlers(folder)}
                                    onStartRenameFolder={() => props.onStartRenameFolder(folder)}
                                    onCancelRenameFolder={props.onCancelRenameFolder}
                                    onRenameFolder={props.onRenameFolder}
                                    onSelectNote={props.onSelectNote}
                                    onStartRenameNote={props.onStartRenameNote}
                                    onCancelRenameNote={props.onCancelRenameNote}
                                    onRenameNote={props.onRenameNote}
                                    onCreateNote={props.onSaveNewNote}
                                    onContextMenu={props.onContextMenu}
                                    isCreatingNoteHere={props.isCreatingNote?.folder === folder}
                                    onCancelCreateNote={props.onCancelCreateNote}
                                    onNoteDragStart={handleNoteDragStart}
                                    onNoteDragEnd={handleNoteDragEnd}
                                />
                            ))}
                    </>
                )}
            </div>
        </div>
    );
}