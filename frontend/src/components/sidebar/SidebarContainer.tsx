import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import { Sidebar } from './Sidebar';
import { ContextMenu, type MenuItem } from '../common/ContextMenu';
import { ConfirmModal } from '../common/ConfirmModal';
import { useNotes } from '../../hooks/useNotes';
import { ROOT_FOLDER_NAME } from '../../api/constants';
import type { SplitDirection } from '../../utils/layoutTree';
import type { MenuContext } from '../../types';

export interface SidebarContainerHandle {
    startCreateNote: (folder?: string) => void;
}

interface SidebarContainerProps {
    notesState: ReturnType<typeof useNotes>;
    onOpenNote: (noteId: string, options?: { newTab?: boolean }) => void;
    onOpenNoteInSplit: (noteId: string, direction: SplitDirection) => void;
    onChatVoiceStart: (folder?: string) => void;
    onSummarize: () => void;
    onOcr: () => void;
}

export const SidebarContainer = forwardRef<SidebarContainerHandle, SidebarContainerProps>(
    function SidebarContainer(
        { notesState, onOpenNote, onOpenNoteInSplit, onChatVoiceStart, onSummarize, onOcr },
        ref
    ) {
        const {
            notes, folders, activeNoteId, isLoading, createNote, deleteNote,
            moveNote, createFolder, renameNote, renameFolder, deleteFolder,
        } = notesState;

        const [menuContext, setMenuContext] = useState<MenuContext | null>(null);
        const [isCreatingFolder, setIsCreatingFolder] = useState(false);
        const [isCreatingNote, setIsCreatingNote] = useState<{ folder: string } | null>(null);
        const [renamingNoteId, setRenamingNoteId] = useState<string | null>(null);
        const [renamingFolderName, setRenamingFolderName] = useState<string | null>(null);
        const [folderToDelete, setFolderToDelete] = useState<string | null>(null);

        const handleContextMenu = (e: React.MouseEvent, context?: MenuContext) => {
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

        const handleStartCreateNote = (folder: string = ROOT_FOLDER_NAME) => {
            setMenuContext(null);
            setIsCreatingFolder(false);
            setRenamingNoteId(null);
            setRenamingFolderName(null);
            setIsCreatingNote({ folder });
        };

        useImperativeHandle(ref, () => ({
            startCreateNote: handleStartCreateNote,
        }));

        const handleStartRenameNote = (id: string) => {
            setRenamingFolderName(null);
            setRenamingNoteId(id);
        };

        const handleStartRenameFolder = (name: string) => {
            setRenamingNoteId(null);
            setRenamingFolderName(name);
        };

        const handleSaveNewNote = async (title: string, folder: string) => {
            setIsCreatingNote(null);
            const created = await createNote(title, folder, '', { select: false });
            if (created) {
                onOpenNote(created.id);
            }
        };

        const getMenuItems = (): MenuItem[] => {
            if (!menuContext) return [];

            if (menuContext.type === 'global') {
                return [
                    { label: 'Создать заметку', shortcut: 'Alt+N', onClick: () => handleStartCreateNote(ROOT_FOLDER_NAME) },
                    { label: 'Создать папку', onClick: () => setIsCreatingFolder(true) },
                    { label: 'Голосовая заметка', onClick: () => onChatVoiceStart(ROOT_FOLDER_NAME) },
                    { label: '---', onClick: () => {} },
                    { label: 'Суммаризировать', shortcut: 'Alt+S', onClick: onSummarize },
                    { label: 'Распознать (OCR)', shortcut: 'Alt+O', onClick: onOcr },
                ];
            }

            if (menuContext.type === 'note') {
                const note = notes.find((n) => n.id === menuContext.id);
                if (!note) return [];
                return [
                    { label: 'Открыть', onClick: () => onOpenNote(note.id) },
                    { label: 'Открыть в новой вкладке', shortcut: 'Ctrl+Клик', onClick: () => onOpenNote(note.id, { newTab: true }) },
                    { label: 'Открыть справа', onClick: () => onOpenNoteInSplit(note.id, 'row') },
                    { label: 'Открыть снизу', onClick: () => onOpenNoteInSplit(note.id, 'column') },
                    { label: '---', onClick: () => {} },
                    { label: 'Переименовать', onClick: () => handleStartRenameNote(note.id) },
                    { label: '---', onClick: () => {} },
                    { label: 'Удалить', shortcut: 'Del', onClick: () => void deleteNote(note.id), danger: true },
                ];
            }

            if (menuContext.type === 'folder') {
                return [
                    { label: 'Создать заметку', shortcut: 'Alt+N', onClick: () => handleStartCreateNote(menuContext.name) },
                    { label: 'Голосовая заметка', onClick: () => onChatVoiceStart(menuContext.name) },
                    { label: 'Переименовать', onClick: () => handleStartRenameFolder(menuContext.name) },
                    { label: '---', onClick: () => {} },
                    { label: 'Удалить папку', onClick: () => setFolderToDelete(menuContext.name), danger: true },
                ];
            }
            return [];
        };

        return (
            <div onContextMenu={(e) => handleContextMenu(e)}>
                <Sidebar
                    notes={notes}
                    folders={folders}
                    activeNoteId={activeNoteId}
                    isLoading={isLoading}
                    isCreatingFolder={isCreatingFolder}
                    isCreatingNote={isCreatingNote}
                    renamingNoteId={renamingNoteId}
                    renamingFolderName={renamingFolderName}
                    onStartCreateNote={handleStartCreateNote}
                    onCreateFolder={() => setIsCreatingFolder(true)}
                    onSaveNewFolder={(name) => { void createFolder(name); setIsCreatingFolder(false); }}
                    onCancelCreateFolder={() => setIsCreatingFolder(false)}
                    onSaveNewNote={(title, folder) => void handleSaveNewNote(title, folder)}
                    onCancelCreateNote={() => setIsCreatingNote(null)}
                    onSelectNote={(note, newTab) => onOpenNote(note.id, { newTab })}
                    onMoveNote={(noteId, targetFolder) => void moveNote(noteId, targetFolder)}
                    onStartRenameNote={handleStartRenameNote}
                    onCancelRenameNote={() => setRenamingNoteId(null)}
                    onRenameNote={renameNote}
                    onStartRenameFolder={handleStartRenameFolder}
                    onCancelRenameFolder={() => setRenamingFolderName(null)}
                    onRenameFolder={renameFolder}
                    onContextMenu={handleContextMenu}
                />

                {menuContext && <ContextMenu x={menuContext.x} y={menuContext.y} items={getMenuItems()} onClose={closeMenu} />}

                <ConfirmModal
                    isOpen={!!folderToDelete}
                    title="Удаление папки"
                    message={`Вы уверены, что хотите удалить папку "${folderToDelete}"?`}
                    onConfirm={() => {
                        if (folderToDelete) void deleteFolder(folderToDelete);
                        setFolderToDelete(null);
                    }}
                    onCancel={() => setFolderToDelete(null)}
                />
            </div>
        );
    }
);