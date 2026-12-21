import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { SidebarContainer, type SidebarContainerHandle } from './sidebar/SidebarContainer';
import { WorkspaceContainer } from './workspace/WorkspaceContainer';
import { ChatContainer, type ChatContainerHandle } from './chat/ChatContainer';
import { ConfirmModal } from './common/ConfirmModal';
import { PluginsModal } from './plugins/PluginsModal';
import { useNotes } from '../hooks/useNotes';
import { useSplitLayout } from '../hooks/useSplitLayout';
import { useChat } from '../hooks/useChat';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import { useHotkeys } from '../hooks/useHotkeys';
import type { Note } from '../types';

export function MainLayout() {
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [isPluginsOpen, setIsPluginsOpen] = useState(false);
    const [voiceFolderId, setVoiceFolderId] = useState<string | null>(null);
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
        onCreateNoteFromChat: async (title, text, folderId) => {
            const created = await notesState.createNote(title, folderId || null, text, {
                select: false,
            });
            if (created) {
                splitLayout.openNoteInActivePane(created.id, { newTab: true });
                return true;
            }
            return false;
        },
    });

    const handleTriggerSummarize = useCallback(
        (noteId?: string) => {
            setIsChatOpen(true);

            const targetNote = noteId
                ? notesState.notes.find((n) => n.id === noteId) ?? null
                : notesState.activeNote;

            if (noteId && targetNote && notesState.activeNoteId !== noteId) {
                notesState.setActiveNoteId(noteId);
                void notesState.flushNoteSave(noteId);
            }

            const trigger = () => {
                const chatHandle = chatRef.current as
                    | (ChatContainerHandle & {
                    triggerSummarize: (targetNoteId?: string) => void;
                })
                    | null;
                chatHandle?.triggerSummarize(targetNote?.id ?? noteId);
            };

            if (noteId && notesState.activeNoteId !== noteId) {
                window.requestAnimationFrame(trigger);
            } else {
                trigger();
            }
        },
        [notesState]
    );

    const handleTriggerOcr = useCallback(
        (noteId?: string) => {
            setIsChatOpen(true);

            const targetNote = noteId
                ? notesState.notes.find((n) => n.id === noteId) ?? null
                : notesState.activeNote;

            if (noteId && targetNote && notesState.activeNoteId !== noteId) {
                notesState.setActiveNoteId(noteId);
                void notesState.flushNoteSave(noteId);
            }

            const trigger = () => {
                const chatHandle = chatRef.current as
                    | (ChatContainerHandle & {
                    triggerOcr: (targetNoteId?: string) => void;
                })
                    | null;
                chatHandle?.triggerOcr(targetNote?.id ?? noteId);
            };

            if (noteId && notesState.activeNoteId !== noteId) {
                window.requestAnimationFrame(trigger);
            } else {
                trigger();
            }
        },
        [notesState]
    );

    useHotkeys(
        {
            onCreateNote: () => {
                const targetFolderId = notesState.activeNote?.folderId ?? null;
                sidebarRef.current?.startCreateNote(targetFolderId);
            },
            onDeleteNote: () => {
                if (notesState.activeNote) {
                    setNoteToDelete(notesState.activeNote);
                }
            },
            onSummarize: () => handleTriggerSummarize(notesState.activeNote?.id),
            onOcr: () => handleTriggerOcr(notesState.activeNote?.id),
            onUndo: notesState.undo,
            onRedo: notesState.redo,
            onSave: () => void notesState.saveNow(),
        },
        !!noteToDelete || isPluginsOpen
    );

    useEffect(() => {
        if (!notesState.error) return;
        const timer = window.setTimeout(notesState.clearError, 5000);
        return () => window.clearTimeout(timer);
    }, [notesState.error]);

    const handleChatVoiceStart = async (folderId: string | null = null) => {
        setIsChatOpen(true);

        if (voice.activeTarget !== null) return;

        setVoiceFolderId(folderId ?? null);
        try {
            await voice.startRecording('chat');
        } catch (e) {
            setVoiceFolderId(null);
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
                onChatVoiceStart={(folderId) => void handleChatVoiceStart(folderId)}
                onSummarize={handleTriggerSummarize}
                onOcr={handleTriggerOcr}
                onOpenPlugins={() => setIsPluginsOpen(true)}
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
                voiceFolderId={voiceFolderId}
                onResetVoiceFolderId={() => setVoiceFolderId(null)}
                onOpenNote={(noteId) => splitLayout.openNoteInActivePane(noteId, { newTab: true })}
            />

            <PluginsModal
                isOpen={isPluginsOpen}
                onClose={() => setIsPluginsOpen(false)}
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