import { useEffect, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { SidebarContainer, type SidebarContainerHandle } from './sidebar/SidebarContainer';
import { WorkspaceContainer } from './workspace/WorkspaceContainer';
import { ChatContainer, type ChatContainerHandle } from './chat/ChatContainer';
import { ConfirmModal } from './common/ConfirmModal';
import { useNotes } from '../hooks/useNotes';
import { useSplitLayout } from '../hooks/useSplitLayout';
import { useChat } from '../hooks/useChat';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import { useHotkeys } from '../hooks/useHotkeys';
import { ROOT_FOLDER_NAME } from '../api/constants';
import type { Note } from '../types';

export function MainLayout() {
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [voiceChatFolder, setVoiceChatFolder] = useState<string>(ROOT_FOLDER_NAME);
    const [noteToDelete, setNoteToDelete] = useState<Note | null>(null);

    const sidebarRef = useRef<SidebarContainerHandle>(null);
    const chatRef = useRef<ChatContainerHandle>(null);

    const notesState = useNotes();
    const voice = useVoiceRecorder();

    const splitLayout = useSplitLayout({
        notes: notesState.notes,
        isLoading: notesState.isLoading,
        fallbackNoteId: notesState.activeNoteId,
        onBeforeLeaveNote: (noteId) => {
            void notesState.flushNoteSave(noteId);
        },
    });

    // Синхронизируем активную заметку (для сайдбара, суммаризации и хоткеев) с активной панелью
    useEffect(() => {
        if (!splitLayout.isReady) return;
        if (splitLayout.activeNoteId !== notesState.activeNoteId) {
            notesState.setActiveNoteId(splitLayout.activeNoteId);
        }
    }, [
        splitLayout.isReady,
        splitLayout.activeNoteId,
        notesState.activeNoteId,
        notesState.setActiveNoteId,
    ]);

    const chat = useChat({
        onCreateNoteFromChat: async (title, text, folder) => {
            const created = await notesState.createNote(title, folder, text, { select: false });
            if (created) {
                splitLayout.openNoteInActivePane(created.id, { newTab: true });
                return true;
            }
            return false;
        },
    });

    const handleTriggerSummarize = () => {
        setIsChatOpen(true);
        chatRef.current?.triggerSummarize();
    };

    const handleTriggerOcr = () => {
        setIsChatOpen(true);
        chatRef.current?.triggerOcr();
    };

    useHotkeys(
        {
            onCreateNote: () => {
                const targetFolder = notesState.activeNote?.folder || ROOT_FOLDER_NAME;
                sidebarRef.current?.startCreateNote(targetFolder);
            },
            onDeleteNote: () => {
                if (notesState.activeNote) {
                    setNoteToDelete(notesState.activeNote);
                }
            },
            onSummarize: handleTriggerSummarize,
            onOcr: handleTriggerOcr,
            onUndo: notesState.undo,
            onRedo: notesState.redo,
            onSave: () => void notesState.saveNow(),
        },
        !!noteToDelete
    );

    useEffect(() => {
        if (!notesState.error) return;
        const timer = window.setTimeout(notesState.clearError, 5000);
        return () => window.clearTimeout(timer);
    }, [notesState.error]);

    const handleChatVoiceStart = async (folder: string = ROOT_FOLDER_NAME) => {
        setIsChatOpen(true);

        if (voice.activeTarget !== null) return;

        setVoiceChatFolder(folder);
        try {
            await voice.startRecording('chat');
        } catch (e) {
            setVoiceChatFolder(ROOT_FOLDER_NAME);
            const message = e instanceof Error ? e.message : 'Ошибка записи голоса.';
            chat.addMessage('assistant', message);
        }
    };

    return (
        <div className="flex h-screen bg-[#121212] text-gray-200 overflow-hidden font-sans relative">
            <SidebarContainer
                ref={sidebarRef}
                notesState={notesState}
                onOpenNote={splitLayout.openNoteInActivePane}
                onOpenNoteInSplit={splitLayout.openNoteInSplit}
                onChatVoiceStart={handleChatVoiceStart}
                onSummarize={handleTriggerSummarize}
                onOcr={handleTriggerOcr}
            />

            <WorkspaceContainer
                notesState={notesState}
                splitLayout={splitLayout}
                isChatOpen={isChatOpen}
                onToggleChat={() => setIsChatOpen(!isChatOpen)}
                voice={voice}
                addMessage={chat.addMessage}
            />

            <ChatContainer
                ref={chatRef}
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
                notesState={notesState}
                voice={voice}
                chat={chat}
                voiceFolder={voiceChatFolder}
                onResetVoiceFolder={() => setVoiceChatFolder(ROOT_FOLDER_NAME)}
                onOpenNote={(noteId) => splitLayout.openNoteInActivePane(noteId, { newTab: true })}
            />

            <ConfirmModal
                isOpen={!!noteToDelete}
                title="Удаление заметки"
                message={`Вы уверены, что хотите удалить заметку "${noteToDelete?.title}"?`}
                onConfirm={() => {
                    if (noteToDelete) void notesState.deleteNote(noteToDelete.id);
                    setNoteToDelete(null);
                }}
                onCancel={() => setNoteToDelete(null)}
            />

            {notesState.error && (
                <div className="fixed bottom-4 right-4 z-50 flex items-center gap-3 bg-[#1e1e1e] border border-red-500/40 text-red-300 px-4 py-3 rounded-md shadow-2xl text-sm animate-in">
                    <AlertCircle size={16} className="text-red-400 shrink-0" />
                    <span>{notesState.error}</span>
                    <button
                        onClick={notesState.clearError}
                        className="text-gray-500 hover:text-gray-300 transition-colors"
                        title="Закрыть"
                    >
                        <X size={14} />
                    </button>
                </div>
            )}
        </div>
    );
}