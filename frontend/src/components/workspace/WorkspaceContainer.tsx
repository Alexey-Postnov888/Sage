import { useRef, useState } from 'react';
import { useNotes } from '../../hooks/useNotes';
import { useSplitLayout } from '../../hooks/useSplitLayout';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import { EditorStateView } from '../editor/rich/EditorStateView';
import { SplitNodeView } from './SplitNodeView';

interface WorkspaceContainerProps {
    notesState: ReturnType<typeof useNotes>;
    splitLayout: ReturnType<typeof useSplitLayout>;
    isChatOpen: boolean;
    isLinksPanelOpen: boolean;
    getNoteLinkCount: (noteId: string) => number;
    onToggleChat: () => void;
    onToggleLinksPanel: () => void;
    onOpenLinkModal: (noteId: string) => void;
    onShowNoteInGraph: (noteId: string) => void;
    voice: ReturnType<typeof useVoiceRecorder>;
    addMessage: (role: 'user' | 'assistant', text: string) => void;
}

export function WorkspaceContainer({
                                       notesState,
                                       splitLayout,
                                       isChatOpen,
                                       isLinksPanelOpen,
                                       getNoteLinkCount,
                                       onToggleChat,
                                       onToggleLinksPanel,
                                       onOpenLinkModal,
                                       onShowNoteInGraph,
                                       voice,
                                       addMessage,
                                   }: WorkspaceContainerProps) {
    const [recordingPaneId, setRecordingPaneId] = useState<string | null>(null);
    const recordingNoteIdRef = useRef<string | null>(null);

    const handleRecordVoice = async (paneId: string, noteId: string) => {
        const isCurrentRecording =
            voice.isRecording && voice.activeTarget === 'editor' && recordingPaneId === paneId;

        if (!isCurrentRecording && voice.activeTarget !== null) return;

        try {
            if (!isCurrentRecording) {
                setRecordingPaneId(paneId);
                recordingNoteIdRef.current = noteId;
                await voice.startRecording('editor');
            } else {
                const targetNoteId = recordingNoteIdRef.current ?? noteId;
                const text = await voice.stopAndRecognize();
                setRecordingPaneId(null);
                recordingNoteIdRef.current = null;

                const targetNote = notesState.notes.find((n) => n.id === targetNoteId);
                if (!targetNote) return;

                if (text.trim()) {
                    const currentContent = notesState.getNoteContent(targetNoteId);
                    const newContent = currentContent
                        ? `${currentContent}\n\n${text.trim()}`
                        : text.trim();
                    notesState.updateNoteContent(targetNoteId, newContent, true);
                    const saved = await notesState.saveContent(
                        targetNoteId,
                        newContent,
                        targetNote.title
                    );
                    if (saved) {
                        addMessage('assistant', 'Текст добавлен в заметку.');
                    }
                } else {
                    addMessage('assistant', 'Речь не распознана или запись слишком короткая.');
                }
            }
        } catch (e: unknown) {
            setRecordingPaneId(null);
            recordingNoteIdRef.current = null;
            const message = e instanceof Error ? e.message : 'Ошибка записи голоса.';
            addMessage('assistant', message);
        }
    };

    const handleCreateNoteInPane = async (paneId: string) => {
        const baseTitle = 'Новая заметка';
        let finalTitle = baseTitle;
        let counter = 1;
        while (notesState.notes.some((n) => n.title === finalTitle)) {
            finalTitle = `${baseTitle} (${counter})`;
            counter++;
        }

        const created = await notesState.createNote(finalTitle, notesState.defaultFolderId, '', {
            select: false,
        });
        if (created) {
            splitLayout.openNoteInPane(paneId, created.id);
        }
    };

    if (notesState.isLoading) {
        return <EditorStateView type="loading" />;
    }

    return (
        <div className="flex-1 flex min-w-0 min-h-0 h-full overflow-hidden">
            <SplitNodeView
                node={splitLayout.root}
                activePaneId={splitLayout.activePaneId}
                paneCount={splitLayout.paneCount}
                isTopRight
                isChatOpen={isChatOpen}
                isLinksPanelOpen={isLinksPanelOpen}
                notesState={notesState}
                recordingPaneId={recordingPaneId}
                isVoiceRecording={voice.isRecording}
                isVoiceRecognizing={voice.isRecognizing}
                voiceActiveTarget={voice.activeTarget}
                getNoteLinkCount={getNoteLinkCount}
                onFocusPane={splitLayout.focusPane}
                onSelectTab={splitLayout.selectTab}
                onCloseTab={splitLayout.closeTab}
                onAddTab={splitLayout.addEmptyTab}
                onSplit={splitLayout.splitPane}
                onClosePane={splitLayout.closePane}
                onResizeSplit={splitLayout.resizeSplit}
                onToggleChat={onToggleChat}
                onToggleLinksPanel={onToggleLinksPanel}
                onOpenLinkModal={onOpenLinkModal}
                onShowNoteInGraph={onShowNoteInGraph}
                onOpenNoteInPane={splitLayout.openNoteInPane}
                onCreateNoteInPane={(paneId) => void handleCreateNoteInPane(paneId)}
                onRecordVoice={(paneId, noteId) => void handleRecordVoice(paneId, noteId)}
                addMessage={addMessage}
            />
        </div>
    );
}