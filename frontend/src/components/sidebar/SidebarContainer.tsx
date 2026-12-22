import { forwardRef, useEffect, useImperativeHandle, useState, type MouseEvent } from 'react';
import { Sidebar } from './Sidebar';
import { ContextMenu, type MenuItem } from '../common/ContextMenu';
import { ConfirmModal } from '../common/ConfirmModal';
import { useNotes } from '../../hooks/useNotes';
import type { SplitDirection } from '../../utils/layoutTree';
import type { MenuContext } from '../../types';
import type { SidebarCreatingItem } from './FolderTreeItem';

export interface SidebarContainerHandle {
    startCreateNote: (folderId?: string | null) => void;
}

interface SidebarContainerProps {
    notesState: ReturnType<typeof useNotes>;
    isGraphOpen: boolean;
    highlightedFolderId?: string | null;
    onOpenNote: (noteId: string, options?: { newTab?: boolean }) => void;
    onOpenNoteInSplit: (noteId: string, direction: SplitDirection) => void;
    onDeleteNote: (noteId: string) => Promise<void> | void;
    onChatVoiceStart: (folderId?: string | null) => void;
    onSummarize: (noteId?: string) => void;
    onOcr: (noteId?: string) => void;
    onOpenPlugins: () => void;
    onToggleGraph: () => void;
    onLinkNote: (noteId: string) => void;
    onUnlinkAllForNote?: (noteId: string) => void;
    onShowNoteInGraph: (noteId: string) => void;
    onShowFolderInGraph?: (folderId: string) => void;
    onHighlightFolder?: (folderId: string | null) => void;
}

type PendingDeletion =
    | { type: 'workspace'; id: string; title: string }
    | { type: 'project'; id: string; title: string }
    | { type: 'folder'; id: string; title: string }
    | null;

export const SidebarContainer = forwardRef<SidebarContainerHandle, SidebarContainerProps>(
    function SidebarContainer(
        {
            notesState,
            isGraphOpen,
            highlightedFolderId = null,
            onOpenNote,
            onOpenNoteInSplit,
            onDeleteNote,
            onChatVoiceStart,
            onSummarize,
            onOcr,
            onOpenPlugins,
            onToggleGraph,
            onLinkNote,
            onUnlinkAllForNote,
            onShowNoteInGraph,
            onShowFolderInGraph,
            onHighlightFolder,
        },
        ref
    ) {
        const {
            workspaces,
            workspaceProjects,
            folders,
            projectFolders,
            notes,
            projectNotes,
            activeWorkspaceId,
            activeProjectId,
            defaultFolderId,
            activeNoteId,
            setActiveNoteId,
            isLoading,
            selectWorkspace,
            selectProject,
            createWorkspace,
            renameWorkspace,
            deleteWorkspace,
            createProject,
            renameProject,
            deleteProject,
            createFolder,
            renameFolder,
            moveFolder,
            deleteFolder,
            createNote,
            moveNote,
            renameNote,
        } = notesState;

        const [menuContext, setMenuContext] = useState<MenuContext | null>(null);
        const [creatingItem, setCreatingItem] = useState<SidebarCreatingItem>(null);
        const [renamingNoteId, setRenamingNoteId] = useState<string | null>(null);
        const [renamingFolderId, setRenamingFolderId] = useState<string | null>(null);
        const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion>(null);

        const handleContextMenu = (e: MouseEvent, context?: MenuContext) => {
            e.preventDefault();
            e.stopPropagation();
            setMenuContext(context || { type: 'global', x: e.clientX, y: e.clientY });
        };

        const closeMenu = () => setMenuContext(null);

        useEffect(() => {
            const handleKeyDown = (e: KeyboardEvent) => {
                if (e.key === 'Escape') closeMenu();
            };

            window.addEventListener('click', closeMenu);
            window.addEventListener('keydown', handleKeyDown);
            return () => {
                window.removeEventListener('click', closeMenu);
                window.removeEventListener('keydown', handleKeyDown);
            };
        }, []);

        const handleStartCreateNote = (folderId: string | null = null) => {
            if (!activeProjectId) return;

            setMenuContext(null);
            setRenamingNoteId(null);
            setRenamingFolderId(null);
            setCreatingItem({ type: 'note', parentFolderId: folderId });
        };

        const handleStartCreateFolder = (parentFolderId: string | null = null) => {
            if (!activeProjectId) return;

            setMenuContext(null);
            setRenamingNoteId(null);
            setRenamingFolderId(null);
            setCreatingItem({ type: 'folder', parentFolderId });
        };

        useImperativeHandle(ref, () => ({
            startCreateNote: handleStartCreateNote,
        }));

        const handleStartRenameNote = (id: string) => {
            setRenamingFolderId(null);
            setRenamingNoteId(id);
        };

        const handleStartRenameFolder = (id: string) => {
            setRenamingNoteId(null);
            setRenamingFolderId(id);
        };

        const handleSaveNewNote = async (title: string, folderId: string | null) => {
            setCreatingItem(null);
            const created = await createNote(title, folderId, '', { select: false });
            if (created) {
                onOpenNote(created.id);
            }
        };

        const handleSaveNewFolder = async (title: string, parentId: string | null) => {
            setCreatingItem(null);
            await createFolder(title, parentId);
        };

        const handleSummarizeNote = (noteId: string) => {
            setActiveNoteId(noteId);
            onOpenNote(noteId);
            onSummarize(noteId);
        };

        const handleOcrNote = (noteId: string) => {
            setActiveNoteId(noteId);
            onOpenNote(noteId);
            onOcr(noteId);
        };

        const getMenuItems = (): MenuItem[] => {
            if (!menuContext) return [];

            if (menuContext.type === 'global') {
                const items: MenuItem[] = [];
                if (activeProjectId) {
                    items.push(
                        {
                            label: 'Создать заметку',
                            shortcut: 'Alt+N',
                            onClick: () => handleStartCreateNote(null),
                        },
                        {
                            label: 'Создать папку',
                            onClick: () => handleStartCreateFolder(null),
                        },
                        {
                            label: 'Голосовая заметка',
                            onClick: () => onChatVoiceStart(null),
                        },
                        {
                            label: isGraphOpen ? 'Вернуться в редактор' : 'Открыть граф заметок',
                            onClick: onToggleGraph,
                        }
                    );
                }
                if (items.length > 0) {
                    items.push({ label: '---', onClick: () => {} });
                }
                items.push(
                    {
                        label: 'Суммаризировать',
                        shortcut: 'Alt+S',
                        onClick: () => onSummarize(activeNoteId ?? undefined),
                    },
                    {
                        label: 'Распознать (OCR)',
                        shortcut: 'Alt+O',
                        onClick: () => onOcr(activeNoteId ?? undefined),
                    }
                );
                return items;
            }

            if (menuContext.type === 'note') {
                const note = notes.find((n) => n.id === menuContext.id);
                if (!note) return [];
                const items: MenuItem[] = [
                    { label: 'Открыть', onClick: () => onOpenNote(note.id) },
                    {
                        label: 'Открыть в новой вкладке',
                        shortcut: 'Ctrl+Клик',
                        onClick: () => onOpenNote(note.id, { newTab: true }),
                    },
                    { label: 'Открыть справа', onClick: () => onOpenNoteInSplit(note.id, 'row') },
                    { label: 'Открыть снизу', onClick: () => onOpenNoteInSplit(note.id, 'column') },
                    { label: '---', onClick: () => {} },
                    {
                        label: 'Связать с заметками…',
                        onClick: () => onLinkNote(note.id),
                    },
                    {
                        label: 'Показать в графе',
                        onClick: () => onShowNoteInGraph(note.id),
                    },
                ];

                if (onUnlinkAllForNote) {
                    items.push({
                        label: 'Отвязать все связи',
                        onClick: () => onUnlinkAllForNote(note.id),
                    });
                }

                items.push(
                    { label: '---', onClick: () => {} },
                    { label: 'Переименовать', onClick: () => handleStartRenameNote(note.id) },
                    { label: '---', onClick: () => {} },
                    {
                        label: 'Суммаризировать',
                        shortcut: 'Alt+S',
                        onClick: () => handleSummarizeNote(note.id),
                    },
                    {
                        label: 'Распознать (OCR)',
                        shortcut: 'Alt+O',
                        onClick: () => handleOcrNote(note.id),
                    },
                    { label: '---', onClick: () => {} },
                    {
                        label: 'Удалить',
                        shortcut: 'Del',
                        onClick: () => void onDeleteNote(note.id),
                        danger: true,
                    }
                );

                return items;
            }

            if (menuContext.type === 'folder') {
                const folder = folders.find((f) => f.id === menuContext.id);
                if (!folder) return [];
                const items: MenuItem[] = [
                    {
                        label: 'Создать заметку',
                        shortcut: 'Alt+N',
                        onClick: () => handleStartCreateNote(folder.id),
                    },
                    {
                        label: 'Создать подпапку',
                        onClick: () => handleStartCreateFolder(folder.id),
                    },
                    {
                        label: 'Голосовая заметка',
                        onClick: () => onChatVoiceStart(folder.id),
                    },
                ];

                if (onShowFolderInGraph) {
                    items.push(
                        { label: '---', onClick: () => {} },
                        {
                            label: 'Показать папку на графе',
                            onClick: () => onShowFolderInGraph(folder.id),
                        }
                    );
                }

                items.push(
                    { label: '---', onClick: () => {} },
                    {
                        label: 'Переименовать',
                        onClick: () => handleStartRenameFolder(folder.id),
                    },
                    { label: '---', onClick: () => {} },
                    {
                        label: 'Удалить папку',
                        onClick: () =>
                            setPendingDeletion({
                                type: 'folder',
                                id: folder.id,
                                title: folder.title,
                            }),
                        danger: true,
                    }
                );

                return items;
            }

            return [];
        };

        const deleteModalTitle =
            pendingDeletion?.type === 'workspace'
                ? 'Удаление воркспейса'
                : pendingDeletion?.type === 'project'
                    ? 'Удаление проекта'
                    : 'Удаление папки';

        const deleteModalMessage =
            pendingDeletion?.type === 'workspace'
                ? `Вы уверены, что хотите удалить воркспейс "${pendingDeletion.title}"?`
                : pendingDeletion?.type === 'project'
                    ? `Вы уверены, что хотите удалить проект "${pendingDeletion.title}"?`
                    : `Вы уверены, что хотите удалить папку "${pendingDeletion?.title}"?`;

        const handleConfirmDelete = () => {
            if (!pendingDeletion) return;

            if (pendingDeletion.type === 'workspace') {
                void deleteWorkspace(pendingDeletion.id);
            } else if (pendingDeletion.type === 'project') {
                void deleteProject(pendingDeletion.id);
            } else if (pendingDeletion.type === 'folder') {
                void deleteFolder(pendingDeletion.id);
            }

            setPendingDeletion(null);
        };

        return (
            <div onContextMenu={(e) => handleContextMenu(e)}>
                <Sidebar
                    workspaces={workspaces}
                    projects={workspaceProjects}
                    projectFolders={projectFolders}
                    projectNotes={projectNotes}
                    allNotes={notes}
                    allFolders={folders}
                    activeWorkspaceId={activeWorkspaceId}
                    activeProjectId={activeProjectId}
                    defaultFolderId={defaultFolderId}
                    activeNoteId={activeNoteId}
                    isLoading={isLoading}
                    isGraphOpen={isGraphOpen}
                    highlightedFolderId={highlightedFolderId}
                    creatingItem={creatingItem}
                    renamingNoteId={renamingNoteId}
                    renamingFolderId={renamingFolderId}
                    onSelectWorkspace={selectWorkspace}
                    onCreateWorkspace={async (title) => {
                        await createWorkspace(title);
                    }}
                    onRenameWorkspace={async (id, title) => {
                        await renameWorkspace(id, title);
                    }}
                    onRequestDeleteWorkspace={(item) =>
                        setPendingDeletion({ type: 'workspace', id: item.id, title: item.title })
                    }
                    onSelectProject={selectProject}
                    onCreateProject={async (title) => {
                        await createProject(title);
                    }}
                    onRenameProject={async (id, title) => {
                        await renameProject(id, title);
                    }}
                    onRequestDeleteProject={(item) =>
                        setPendingDeletion({ type: 'project', id: item.id, title: item.title })
                    }
                    onStartCreateNote={handleStartCreateNote}
                    onStartCreateFolder={handleStartCreateFolder}
                    onSaveNewFolder={(title, parentId) => void handleSaveNewFolder(title, parentId)}
                    onSaveNewNote={(title, folderId) => void handleSaveNewNote(title, folderId)}
                    onCancelCreate={() => setCreatingItem(null)}
                    onSelectNote={(note, newTab) => onOpenNote(note.id, { newTab })}
                    onHighlightFolder={onHighlightFolder}
                    onMoveNote={(noteId, targetFolderId) => void moveNote(noteId, targetFolderId)}
                    onMoveFolder={(folderId, targetParentId) =>
                        void moveFolder(folderId, targetParentId)
                    }
                    onStartRenameNote={handleStartRenameNote}
                    onCancelRenameNote={() => setRenamingNoteId(null)}
                    onRenameNote={(id, newTitle) => void renameNote(id, newTitle)}
                    onStartRenameFolder={handleStartRenameFolder}
                    onCancelRenameFolder={() => setRenamingFolderId(null)}
                    onRenameFolder={(id, newTitle) => void renameFolder(id, newTitle)}
                    onContextMenu={handleContextMenu}
                    onOpenPlugins={onOpenPlugins}
                    onToggleGraph={onToggleGraph}
                />

                {menuContext && (
                    <ContextMenu
                        x={menuContext.x}
                        y={menuContext.y}
                        items={getMenuItems()}
                        onClose={closeMenu}
                    />
                )}

                <ConfirmModal
                    isOpen={!!pendingDeletion}
                    title={deleteModalTitle}
                    message={deleteModalMessage}
                    onConfirm={handleConfirmDelete}
                    onCancel={() => setPendingDeletion(null)}
                />
            </div>
        );
    }
);