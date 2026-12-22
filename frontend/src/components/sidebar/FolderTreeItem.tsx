import { useEffect, useRef, useState, type DragEvent, type MouseEvent } from 'react';
import { ChevronDown, ChevronRight, Folder as FolderIcon } from 'lucide-react';
import type { Folder, MenuContext, Note } from '../../types';
import type { FolderDropHandlers } from '../../hooks/useNoteDragAndDrop';
import { getChildFolders } from '../../utils/folderTree';
import { getFolderColor } from '../../utils/graphLinks';
import { NewItemInput } from './NewItemInput';
import { NoteItem } from './NoteItem';

export type SidebarCreatingItem =
    | { type: 'note'; parentFolderId: string | null }
    | { type: 'folder'; parentFolderId: string | null }
    | null;

interface FolderTreeItemProps {
    folder: Folder;
    allProjectFolders: Folder[];
    allProjectNotes: Note[];
    activeNoteId: string | null;
    isGraphOpen?: boolean;
    highlightedFolderId?: string | null;
    creatingItem: SidebarCreatingItem;
    renamingFolderId: string | null;
    renamingNoteId: string | null;
    draggedNoteId: string | null;
    draggedFolderId: string | null;
    dropTargetFolderId: string | null;
    getFolderDropHandlers: (folderId: string) => FolderDropHandlers;
    onSaveNewNote: (title: string, folderId: string | null) => void;
    onSaveNewFolder: (title: string, parentId: string | null) => void;
    onCancelCreate: () => void;
    onSelectNote: (note: Note, newTab?: boolean) => void;
    onHighlightFolder?: (folderId: string | null) => void;
    onStartRenameFolder: (id: string) => void;
    onCancelRenameFolder: () => void;
    onRenameFolder: (id: string, newTitle: string) => void;
    onStartRenameNote: (id: string) => void;
    onCancelRenameNote: () => void;
    onRenameNote: (id: string, newTitle: string) => void;
    onContextMenu: (e: MouseEvent, context: MenuContext) => void;
    onNoteDragStart: (e: DragEvent, noteId: string) => void;
    onNoteDragEnd: () => void;
    onFolderDragStart: (e: DragEvent, folderId: string) => void;
    onFolderDragEnd: () => void;
}

export function FolderTreeItem({
                                   folder,
                                   allProjectFolders,
                                   allProjectNotes,
                                   activeNoteId,
                                   isGraphOpen = false,
                                   highlightedFolderId = null,
                                   creatingItem,
                                   renamingFolderId,
                                   renamingNoteId,
                                   draggedNoteId,
                                   draggedFolderId,
                                   dropTargetFolderId,
                                   getFolderDropHandlers,
                                   onSaveNewNote,
                                   onSaveNewFolder,
                                   onCancelCreate,
                                   onSelectNote,
                                   onHighlightFolder,
                                   onStartRenameFolder,
                                   onCancelRenameFolder,
                                   onRenameFolder,
                                   onStartRenameNote,
                                   onCancelRenameNote,
                                   onRenameNote,
                                   onContextMenu,
                                   onNoteDragStart,
                                   onNoteDragEnd,
                                   onFolderDragStart,
                                   onFolderDragEnd,
                               }: FolderTreeItemProps) {
    const [isExpanded, setIsExpanded] = useState(true);
    const [editValue, setEditValue] = useState(folder.title);
    const isSubmittedRef = useRef(false);

    const isRenaming = renamingFolderId === folder.id;
    const isDropTarget = dropTargetFolderId === folder.id;
    const isDragging = draggedFolderId === folder.id;
    const isHighlighted = isGraphOpen && highlightedFolderId === folder.id;
    const folderColor = getFolderColor(folder.id);

    const isCreatingNoteHere =
        creatingItem?.type === 'note' && creatingItem.parentFolderId === folder.id;
    const isCreatingSubfolderHere =
        creatingItem?.type === 'folder' && creatingItem.parentFolderId === folder.id;

    const childFolders = getChildFolders(allProjectFolders, folder.id);
    const folderNotes = allProjectNotes.filter((n) => n.folderId === folder.id);
    const dropHandlers = getFolderDropHandlers(folder.id);

    useEffect(() => {
        if (isCreatingNoteHere || isCreatingSubfolderHere) {
            setIsExpanded(true);
        }
    }, [isCreatingNoteHere, isCreatingSubfolderHere]);

    useEffect(() => {
        if (!isDropTarget || isExpanded) return;
        const timer = window.setTimeout(() => setIsExpanded(true), 450);
        return () => window.clearTimeout(timer);
    }, [isDropTarget, isExpanded]);

    useEffect(() => {
        setEditValue(folder.title);
        if (isRenaming) {
            isSubmittedRef.current = false;
        }
    }, [folder.title, isRenaming]);

    const handleCommitFolderName = () => {
        if (isSubmittedRef.current) return;
        isSubmittedRef.current = true;

        const trimmed = editValue.trim();
        if (trimmed && trimmed !== folder.title) {
            onRenameFolder(folder.id, trimmed);
        } else {
            setEditValue(folder.title);
        }
        onCancelRenameFolder();
    };

    const handleCancelFolderName = () => {
        if (isSubmittedRef.current) return;
        isSubmittedRef.current = true;
        setEditValue(folder.title);
        onCancelRenameFolder();
    };

    const handleDrop = (e: DragEvent) => {
        setIsExpanded(true);
        dropHandlers.onDrop(e);
    };

    const handleFolderRowClick = () => {
        if (isRenaming) return;
        if (isGraphOpen && onHighlightFolder) {
            onHighlightFolder(isHighlighted ? null : folder.id);
        } else {
            setIsExpanded((prev) => !prev);
        }
    };

    return (
        <div
            onDragOver={dropHandlers.onDragOver}
            onDragLeave={dropHandlers.onDragLeave}
            onDrop={handleDrop}
            className={`mb-1 rounded-md p-0.5 transition-colors ${
                isDropTarget ? 'bg-blue-500/10 ring-1 ring-blue-500/40' : ''
            } ${isDragging ? 'opacity-40' : ''}`}
        >
            <div
                draggable={!isRenaming}
                onDragStart={(e) => onFolderDragStart(e, folder.id)}
                onDragEnd={onFolderDragEnd}
                className={`flex items-center gap-1.5 p-1.5 cursor-pointer select-none rounded transition-colors ${
                    isHighlighted
                        ? 'bg-blue-500/15 text-gray-100 ring-1 ring-blue-500/40'
                        : 'text-gray-500 hover:text-gray-300 hover:bg-[#1e1e1e]'
                }`}
                onClick={handleFolderRowClick}
                onContextMenu={(e) =>
                    onContextMenu(e, { type: 'folder', id: folder.id, x: e.clientX, y: e.clientY })
                }
                onDoubleClick={() => onStartRenameFolder(folder.id)}
                title={
                    isGraphOpen
                        ? isHighlighted
                            ? 'Клик — снять подсветку папки на графе'
                            : 'Клик — подсветить заметки папки на графе'
                        : undefined
                }
            >
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        setIsExpanded((prev) => !prev);
                    }}
                    className="p-0.5 -m-0.5 rounded hover:bg-[#2a2a2a] text-gray-500 hover:text-gray-200 transition-colors shrink-0"
                    title={isExpanded ? 'Свернуть папку' : 'Развернуть папку'}
                >
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>

                <FolderIcon
                    size={14}
                    className={`shrink-0 ${
                        isDropTarget ? 'text-blue-400' : isGraphOpen ? '' : 'text-gray-600'
                    }`}
                    style={isGraphOpen && !isDropTarget ? { color: folderColor } : undefined}
                />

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
                    <span
                        className={`text-xs font-medium tracking-wider truncate flex-1 ${
                            isDropTarget ? 'text-blue-300' : ''
                        }`}
                    >
                        {folder.title}
                    </span>
                )}

                {isGraphOpen && !isRenaming && (
                    <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: folderColor }}
                    />
                )}
            </div>

            {isExpanded && (
                <div className="ml-3.5 pl-1 border-l border-[#242424] mt-0.5 space-y-0.5">
                    {isCreatingSubfolderHere && (
                        <NewItemInput
                            type="folder"
                            onSave={(name) => onSaveNewFolder(name, folder.id)}
                            onCancel={onCancelCreate}
                        />
                    )}

                    {childFolders.map((child) => (
                        <FolderTreeItem
                            key={child.id}
                            folder={child}
                            allProjectFolders={allProjectFolders}
                            allProjectNotes={allProjectNotes}
                            activeNoteId={activeNoteId}
                            isGraphOpen={isGraphOpen}
                            highlightedFolderId={highlightedFolderId}
                            creatingItem={creatingItem}
                            renamingFolderId={renamingFolderId}
                            renamingNoteId={renamingNoteId}
                            draggedNoteId={draggedNoteId}
                            draggedFolderId={draggedFolderId}
                            dropTargetFolderId={dropTargetFolderId}
                            getFolderDropHandlers={getFolderDropHandlers}
                            onSaveNewNote={onSaveNewNote}
                            onSaveNewFolder={onSaveNewFolder}
                            onCancelCreate={onCancelCreate}
                            onSelectNote={onSelectNote}
                            onHighlightFolder={onHighlightFolder}
                            onStartRenameFolder={onStartRenameFolder}
                            onCancelRenameFolder={onCancelRenameFolder}
                            onRenameFolder={onRenameFolder}
                            onStartRenameNote={onStartRenameNote}
                            onCancelRenameNote={onCancelRenameNote}
                            onRenameNote={onRenameNote}
                            onContextMenu={onContextMenu}
                            onNoteDragStart={onNoteDragStart}
                            onNoteDragEnd={onNoteDragEnd}
                            onFolderDragStart={onFolderDragStart}
                            onFolderDragEnd={onFolderDragEnd}
                        />
                    ))}

                    {isCreatingNoteHere && (
                        <NewItemInput
                            type="note"
                            onSave={(name) => onSaveNewNote(name, folder.id)}
                            onCancel={onCancelCreate}
                        />
                    )}

                    {folderNotes.map((note) => (
                        <NoteItem
                            key={note.id}
                            title={note.title}
                            isActive={note.id === activeNoteId}
                            isRenaming={note.id === renamingNoteId}
                            isDragging={note.id === draggedNoteId}
                            onClick={(e) => onSelectNote(note, e.ctrlKey || e.metaKey)}
                            onMiddleClick={() => onSelectNote(note, true)}
                            onContextMenu={(e) =>
                                onContextMenu(e, {
                                    type: 'note',
                                    id: note.id,
                                    x: e.clientX,
                                    y: e.clientY,
                                })
                            }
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