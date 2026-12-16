import { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { ContextMenu } from '../common/ContextMenu';
import { ConfirmModal } from '../common/ConfirmModal';
import { useNotes } from '../../hooks/useNotes';
import { ROOT_FOLDER_NAME } from '../../api/constants';
import type { MenuContext } from '../../types';

interface SidebarContainerProps {
    notesState: ReturnType<typeof useNotes>;
    onChatVoiceStart: (folder?: string) => void;
}

export function SidebarContainer({ notesState, onChatVoiceStart }: SidebarContainerProps) {
    const {
        notes, folders, activeNoteId, selectNote, createNote, deleteNote,
        createFolder, renameNote, renameFolder, deleteFolder,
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

    const handleStartCreateNote = (folder: string = ROOT_FOLDER_NAME) => setIsCreatingNote({ folder });

    const handleStartRenameNote = (id: string) => {
        setRenamingFolderName(null);
        setRenamingNoteId(id);
    };

    const handleStartRenameFolder = (name: string) => {
        setRenamingNoteId(null);
        setRenamingFolderName(name);
    };

    const getMenuItems = () => {
        if (!menuContext) return [];

        if (menuContext.type === 'global') {
            return [
                { label: 'Создать заметку', onClick: () => handleStartCreateNote(ROOT_FOLDER_NAME) },
                { label: 'Создать папку', onClick: () => setIsCreatingFolder(true) },
                { label: 'Голосовая заметка', onClick: () => onChatVoiceStart(ROOT_FOLDER_NAME) },
            ];
        }

        if (menuContext.type === 'note') {
            const note = notes.find((n) => n.id === menuContext.id);
            if (!note) return [];
            return [
                { label: 'Открыть', onClick: () => selectNote(note) },
                { label: 'Переименовать', onClick: () => handleStartRenameNote(note.id) },
                { label: 'Скопировать', onClick: () => console.log('Копирование...') },
                { label: '---', onClick: () => {} },
                { label: 'Удалить', onClick: () => void deleteNote(note.id), danger: true },
            ];
        }

        if (menuContext.type === 'folder') {
            return [
                { label: 'Создать заметку', onClick: () => handleStartCreateNote(menuContext.name) },
                { label: 'Голосовая заметка', onClick: () => onChatVoiceStart(menuContext.name) },
                { label: 'Переименовать', onClick: () => handleStartRenameFolder(menuContext.name) },
                { label: 'Вставить заметку', onClick: () => console.log('Вставка...') },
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
                isCreatingFolder={isCreatingFolder}
                isCreatingNote={isCreatingNote}
                renamingNoteId={renamingNoteId}
                renamingFolderName={renamingFolderName}
                onStartCreateNote={handleStartCreateNote}
                onCreateFolder={() => setIsCreatingFolder(true)}
                onSaveNewFolder={(name) => { void createFolder(name); setIsCreatingFolder(false); }}
                onCancelCreateFolder={() => setIsCreatingFolder(false)}
                onSaveNewNote={(title, folder) => { void createNote(title, folder, '', { select: true }); setIsCreatingNote(null); }}
                onCancelCreateNote={() => setIsCreatingNote(null)}
                onSelectNote={selectNote}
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