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
    const [folderToDelete, setFolderToDelete] = useState<string | null>(null);

    const handleContextMenu = (e: React.MouseEvent, context?: MenuContext) => {
        e.preventDefault();
        e.stopPropagation();
        setMenuContext(context || { type: 'global', x: e.clientX, y: e.clientY });
    };

    const closeMenu = () => setMenuContext(null);

    useEffect(() => {
        window.addEventListener('click', closeMenu);
        return () => window.removeEventListener('click', closeMenu);
    }, []);

    const handleStartCreateNote = (folder: string = ROOT_FOLDER_NAME) => setIsCreatingNote({ folder });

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
                { label: 'Переименовать', onClick: () => window.dispatchEvent(new CustomEvent('rename-note-trigger', { detail: note.title })) },
                { label: 'Скопировать', onClick: () => console.log('Копирование...') },
                { label: '---', onClick: () => {} },
                { label: 'Удалить', onClick: () => void deleteNote(note.id), danger: true },
            ];
        }

        if (menuContext.type === 'folder') {
            return [
                { label: 'Создать заметку', onClick: () => handleStartCreateNote(menuContext.name) },
                { label: 'Голосовая заметка', onClick: () => onChatVoiceStart(menuContext.name) },
                { label: 'Переименовать', onClick: () => window.dispatchEvent(new CustomEvent('rename-folder-trigger', { detail: menuContext.name })) },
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
                onStartCreateNote={handleStartCreateNote}
                onCreateFolder={() => setIsCreatingFolder(true)}
                onSaveNewFolder={(name) => { void createFolder(name); setIsCreatingFolder(false); }}
                onCancelCreateFolder={() => setIsCreatingFolder(false)}
                onSaveNewNote={(title, folder) => { void createNote(title, folder, '', { select: true }); setIsCreatingNote(null); }}
                onCancelCreateNote={() => setIsCreatingNote(null)}
                onSelectNote={selectNote}
                onRenameNote={renameNote}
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