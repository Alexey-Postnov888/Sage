import type { MouseEvent } from 'react';
import { Plus, FolderPlus, Loader2, Network, Puzzle } from 'lucide-react';
import type { Folder, MenuContext, Note, Project, Workspace } from '../../types';
import { useNoteDragAndDrop } from '../../hooks/useNoteDragAndDrop';
import { getRootFolders } from '../../utils/folderTree';
import { NewItemInput } from './NewItemInput';
import { NoteItem } from './NoteItem';
import { FolderTreeItem, type SidebarCreatingItem } from './FolderTreeItem';
import { WorkspaceProjectBar } from './WorkspaceProjectBar';
import type { EntityOption } from './EntityDropdown';

interface SidebarProps {
    workspaces: Workspace[];
    projects: Project[];
    projectFolders: Folder[];
    projectNotes: Note[];
    allNotes: Note[];
    allFolders: Folder[];
    activeWorkspaceId: string | null;
    activeProjectId: string | null;
    defaultFolderId: string | null;
    activeNoteId: string | null;
    isLoading: boolean;
    isGraphOpen: boolean;
    highlightedFolderId?: string | null;
    creatingItem: SidebarCreatingItem;
    renamingNoteId: string | null;
    renamingFolderId: string | null;
    onSelectWorkspace: (id: string) => void;
    onCreateWorkspace: (title: string) => Promise<void> | void;
    onRenameWorkspace: (id: string, title: string) => Promise<void> | void;
    onRequestDeleteWorkspace: (item: EntityOption) => void;
    onSelectProject: (id: string) => void;
    onCreateProject: (title: string) => Promise<void> | void;
    onRenameProject: (id: string, title: string) => Promise<void> | void;
    onRequestDeleteProject: (item: EntityOption) => void;
    onStartCreateNote: (folderId?: string | null) => void;
    onStartCreateFolder: (parentFolderId?: string | null) => void;
    onSaveNewFolder: (name: string, parentId: string | null) => void;
    onSaveNewNote: (title: string, folderId: string | null) => void;
    onCancelCreate: () => void;
    onSelectNote: (note: Note, newTab?: boolean) => void;
    onHighlightFolder?: (folderId: string | null) => void;
    onMoveNote: (noteId: string, targetFolderId: string) => void;
    onMoveFolder: (folderId: string, targetParentId: string | null) => void;
    onStartRenameNote: (id: string) => void;
    onCancelRenameNote: () => void;
    onRenameNote: (id: string, newTitle: string) => void;
    onStartRenameFolder: (id: string) => void;
    onCancelRenameFolder: () => void;
    onRenameFolder: (id: string, newTitle: string) => void;
    onContextMenu: (e: MouseEvent, context: MenuContext) => void;
    onOpenPlugins: () => void;
    onToggleGraph: () => void;
}

export function Sidebar(props: SidebarProps) {
    const rootFolders = getRootFolders(props.projectFolders);
    const projectFolderIds = new Set(props.projectFolders.map((f) => f.id));
    const rootNotes = props.projectNotes.filter(
        (n) => !n.folderId || !projectFolderIds.has(n.folderId)
    );

    const isCreatingRootFolder =
        props.creatingItem?.type === 'folder' && props.creatingItem.parentFolderId === null;
    const isCreatingRootNote =
        props.creatingItem?.type === 'note' && props.creatingItem.parentFolderId === null;

    const {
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
    } = useNoteDragAndDrop({
        notes: props.allNotes,
        folders: props.allFolders,
        onMoveNote: props.onMoveNote,
        onMoveFolder: props.onMoveFolder,
    });

    const isDraggingNestedFolder = Boolean(
        draggedFolderId &&
        props.allFolders.find((f) => f.id === draggedFolderId)?.parentId !== null
    );

    const isEmptyProject =
        rootFolders.length === 0 &&
        rootNotes.length === 0 &&
        !isCreatingRootFolder &&
        !isCreatingRootNote;

    return (
        <div className="w-60 shrink-0 bg-[#181818] border-r border-[#2a2a2a] flex flex-col h-full z-10">
            <div className="p-3.5 border-b border-[#2a2a2a] flex justify-between items-center bg-[#1e1e1e] shrink-0">
                <h2 className="text-gray-200 font-medium text-sm tracking-wide flex items-center gap-2">
                    <span className="text-gray-500">✦</span> Sage
                </h2>
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        disabled={!props.activeProjectId}
                        onClick={props.onToggleGraph}
                        className={`p-1 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
                            props.isGraphOpen
                                ? 'bg-blue-500/20 text-blue-400'
                                : 'bg-transparent hover:bg-[#2a2a2a] text-gray-500 hover:text-gray-300'
                        }`}
                        title={props.isGraphOpen ? 'Вернуться в редактор' : 'Открыть граф заметок'}
                    >
                        <Network size={16} />
                    </button>
                    <button
                        type="button"
                        onClick={props.onOpenPlugins}
                        className="p-1 bg-transparent hover:bg-[#2a2a2a] text-gray-500 hover:text-gray-300 rounded transition-colors"
                        title="Плагины"
                    >
                        <Puzzle size={16} />
                    </button>
                    <button
                        type="button"
                        disabled={!props.activeProjectId}
                        onClick={() => props.onStartCreateFolder(null)}
                        className="p-1 bg-transparent hover:bg-[#2a2a2a] text-gray-500 hover:text-gray-300 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Создать папку в проекте"
                    >
                        <FolderPlus size={16} />
                    </button>
                    <button
                        type="button"
                        disabled={!props.activeProjectId}
                        onClick={() => props.onStartCreateNote(null)}
                        className="p-1 bg-transparent hover:bg-[#2a2a2a] text-gray-500 hover:text-gray-300 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Создать заметку (Alt+N)"
                    >
                        <Plus size={16} />
                    </button>
                </div>
            </div>

            <WorkspaceProjectBar
                workspaces={props.workspaces}
                projects={props.projects}
                activeWorkspaceId={props.activeWorkspaceId}
                activeProjectId={props.activeProjectId}
                onSelectWorkspace={props.onSelectWorkspace}
                onCreateWorkspace={props.onCreateWorkspace}
                onRenameWorkspace={props.onRenameWorkspace}
                onRequestDeleteWorkspace={props.onRequestDeleteWorkspace}
                onSelectProject={props.onSelectProject}
                onCreateProject={props.onCreateProject}
                onRenameProject={props.onRenameProject}
                onRequestDeleteProject={props.onRequestDeleteProject}
            />

            <div className="flex-1 overflow-y-auto p-2 custom-scrollbar flex flex-col">
                {props.isLoading ? (
                    <div className="flex items-center justify-center gap-2 text-gray-500 text-xs mt-8">
                        <Loader2 size={14} className="animate-spin" />
                        <span>Загрузка...</span>
                    </div>
                ) : !props.activeWorkspaceId ? (
                    <p className="text-xs text-gray-500 text-center px-3 mt-6">
                        Создайте воркспейс сверху, чтобы начать работу
                    </p>
                ) : !props.activeProjectId ? (
                    <p className="text-xs text-gray-500 text-center px-3 mt-6">
                        Создайте проект в текущем воркспейсе
                    </p>
                ) : (
                    <>
                        {isCreatingRootFolder && (
                            <NewItemInput
                                type="folder"
                                onSave={(name) => props.onSaveNewFolder(name, null)}
                                onCancel={props.onCancelCreate}
                            />
                        )}

                        {isEmptyProject ? (
                            <p className="text-xs text-gray-500 text-center px-3 mt-6">
                                В проекте пока нет папок и заметок. Создайте папку или заметку
                                сверху.
                            </p>
                        ) : (
                            <>
                                {rootFolders.map((folder) => (
                                    <FolderTreeItem
                                        key={folder.id}
                                        folder={folder}
                                        allProjectFolders={props.projectFolders}
                                        allProjectNotes={props.projectNotes}
                                        activeNoteId={props.activeNoteId}
                                        isGraphOpen={props.isGraphOpen}
                                        highlightedFolderId={props.highlightedFolderId}
                                        creatingItem={props.creatingItem}
                                        renamingFolderId={props.renamingFolderId}
                                        renamingNoteId={props.renamingNoteId}
                                        draggedNoteId={draggedNoteId}
                                        draggedFolderId={draggedFolderId}
                                        dropTargetFolderId={dropTargetFolderId}
                                        getFolderDropHandlers={getFolderDropHandlers}
                                        onSaveNewNote={props.onSaveNewNote}
                                        onSaveNewFolder={props.onSaveNewFolder}
                                        onCancelCreate={props.onCancelCreate}
                                        onSelectNote={props.onSelectNote}
                                        onHighlightFolder={props.onHighlightFolder}
                                        onStartRenameFolder={props.onStartRenameFolder}
                                        onCancelRenameFolder={props.onCancelRenameFolder}
                                        onRenameFolder={props.onRenameFolder}
                                        onStartRenameNote={props.onStartRenameNote}
                                        onCancelRenameNote={props.onCancelRenameNote}
                                        onRenameNote={props.onRenameNote}
                                        onContextMenu={props.onContextMenu}
                                        onNoteDragStart={handleNoteDragStart}
                                        onNoteDragEnd={handleNoteDragEnd}
                                        onFolderDragStart={handleFolderDragStart}
                                        onFolderDragEnd={handleFolderDragEnd}
                                    />
                                ))}

                                {(isCreatingRootNote || rootNotes.length > 0) && (
                                    <div className="space-y-0.5 mt-1">
                                        {isCreatingRootNote && (
                                            <NewItemInput
                                                type="note"
                                                onSave={(name) => props.onSaveNewNote(name, null)}
                                                onCancel={props.onCancelCreate}
                                            />
                                        )}

                                        {rootNotes.map((note) => (
                                            <NoteItem
                                                key={note.id}
                                                title={note.title}
                                                isActive={note.id === props.activeNoteId}
                                                isRenaming={note.id === props.renamingNoteId}
                                                isDragging={note.id === draggedNoteId}
                                                onClick={(e) =>
                                                    props.onSelectNote(
                                                        note,
                                                        e.ctrlKey || e.metaKey
                                                    )
                                                }
                                                onMiddleClick={() =>
                                                    props.onSelectNote(note, true)
                                                }
                                                onContextMenu={(e) =>
                                                    props.onContextMenu(e, {
                                                        type: 'note',
                                                        id: note.id,
                                                        x: e.clientX,
                                                        y: e.clientY,
                                                    })
                                                }
                                                onStartRename={() =>
                                                    props.onStartRenameNote(note.id)
                                                }
                                                onRename={(newTitle) =>
                                                    props.onRenameNote(note.id, newTitle)
                                                }
                                                onCancelRename={props.onCancelRenameNote}
                                                onDragStart={(e) =>
                                                    handleNoteDragStart(e, note.id)
                                                }
                                                onDragEnd={handleNoteDragEnd}
                                            />
                                        ))}
                                    </div>
                                )}
                            </>
                        )}

                        {isDraggingNestedFolder && (
                            <div
                                {...rootDropHandlers}
                                className={`mt-auto pt-4 pb-3 px-2 rounded-md border border-dashed text-center text-[11px] transition-colors ${
                                    isRootDropTarget
                                        ? 'border-blue-400/70 bg-blue-500/15 text-blue-200'
                                        : 'border-[#333] text-gray-500'
                                }`}
                            >
                                Перетащите сюда, чтобы вынести папку в корень проекта
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}