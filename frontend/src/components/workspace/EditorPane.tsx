import { useRef } from 'react';
import { RichNoteEditor } from '../editor/rich/RichNoteEditor';
import { PaneTabBar } from './PaneTabBar';
import { PaneHeader } from './PaneHeader';
import { EmptyTabView } from './EmptyTabView';
import { PaneDropOverlay } from './PaneDropOverlay';
import { useNotes } from '../../hooks/useNotes';
import { useOcr, buildAttachmentMarkdown } from '../../hooks/useOcr';
import { usePaneSize } from '../../hooks/usePaneSize';
import { usePaneNoteDrop } from '../../hooks/usePaneNoteDrop';
import type { LeafNode, SplitDirection, SplitPlacement } from '../../utils/layoutTree';

interface EditorPaneProps {
    leaf: LeafNode;
    isPaneActive: boolean;
    canClosePane: boolean;
    isMaxPanes: boolean;
    isTopRightPane: boolean;
    isChatOpen: boolean;
    isLinksPanelOpen: boolean;
    notesState: ReturnType<typeof useNotes>;
    isRecording: boolean;
    isVoiceLoading: boolean;
    isVoiceDisabled: boolean;
    getNoteLinkCount: (noteId: string) => number;
    onFocusPane: () => void;
    onSelectTab: (tabId: string) => void;
    onCloseTab: (tabId: string) => void;
    onAddTab: () => void;
    onSplit: (
        direction: SplitDirection,
        noteId?: string | null,
        placement?: SplitPlacement
    ) => void;
    onClosePane: () => void;
    onToggleChat: () => void;
    onToggleLinksPanel: () => void;
    onOpenLinkModal: (noteId: string) => void;
    onShowNoteInGraph: (noteId: string) => void;
    onOpenNoteInPane: (noteId: string, options?: { newTab?: boolean }) => void;
    onCreateNoteInPane: () => void;
    onRecordVoice: (paneId: string, noteId: string) => void;
    addMessage: (role: 'user' | 'assistant', text: string) => void;
}

export function EditorPane({
                               leaf,
                               isPaneActive,
                               canClosePane,
                               isMaxPanes,
                               isTopRightPane,
                               isChatOpen,
                               isLinksPanelOpen,
                               notesState,
                               isRecording,
                               isVoiceLoading,
                               isVoiceDisabled,
                               getNoteLinkCount,
                               onFocusPane,
                               onSelectTab,
                               onCloseTab,
                               onAddTab,
                               onSplit,
                               onClosePane,
                               onToggleChat,
                               onToggleLinksPanel,
                               onOpenLinkModal,
                               onShowNoteInGraph,
                               onOpenNoteInPane,
                               onCreateNoteInPane,
                               onRecordVoice,
                               addMessage,
                           }: EditorPaneProps) {
    const paneRef = useRef<HTMLDivElement>(null);
    const bodyRef = useRef<HTMLDivElement>(null);

    const { isOcrLoading, uploadAndRecognize } = useOcr();
    const { canSplitRow, canSplitColumn } = usePaneSize({ paneRef, isMaxPanes });

    const {
        dropZone,
        handlePaneDragLeave,
        handleTabBarDragOver,
        handleTabBarDrop,
        handleBodyDragOver,
        handleBodyDrop,
    } = usePaneNoteDrop({
        paneRef,
        bodyRef,
        canSplitRow,
        canSplitColumn,
        onOpenInNewTab: (noteId) => onOpenNoteInPane(noteId, { newTab: true }),
        onSplitWithNote: (direction, noteId, placement) => onSplit(direction, noteId, placement),
    });

    const activeTab = leaf.tabs.find((t) => t.id === leaf.activeTabId) ?? null;
    const noteId = activeTab?.noteId ?? null;
    const note = noteId ? notesState.notes.find((n) => n.id === noteId) ?? null : null;
    const content = notesState.getNoteContent(noteId);

    const handleUploadFiles = async (files: File[]) => {
        if (!noteId || !note || files.length === 0) return;

        let currentContent = notesState.getNoteContent(noteId);

        for (const file of files) {
            addMessage('assistant', `Загружаю файл "${file.name}"...`);

            try {
                const { fileData, text, isOcrSupported, ocrError } = await uploadAndRecognize(
                    file,
                    noteId
                );

                if (!fileData) {
                    addMessage(
                        'assistant',
                        `Ошибка: не удалось получить данные файла "${file.name}".`
                    );
                    continue;
                }

                const attachmentMarkdown = buildAttachmentMarkdown(fileData, text);
                currentContent = currentContent
                    ? `${currentContent}\n\n${attachmentMarkdown}`
                    : attachmentMarkdown;

                notesState.updateNoteContent(noteId, currentContent, true);
                const saved = await notesState.saveContent(noteId, currentContent, note.title);
                if (!saved) continue;

                if (ocrError) {
                    addMessage(
                        'assistant',
                        `Файл "${fileData.filename}" прикреплён и сохранён, но OCR завершился с ошибкой: ${ocrError}`
                    );
                } else if (isOcrSupported && text) {
                    addMessage(
                        'assistant',
                        `Файл "${fileData.filename}" прикреплён, текст распознан и сохранён.`
                    );
                } else if (isOcrSupported) {
                    addMessage(
                        'assistant',
                        `Файл "${fileData.filename}" прикреплён и сохранён, но текст на нём не найден.`
                    );
                } else {
                    addMessage('assistant', `Файл "${fileData.filename}" прикреплён и сохранён.`);
                }
            } catch (e: unknown) {
                const message =
                    e instanceof Error ? e.message : 'Не удалось загрузить файл.';
                addMessage('assistant', `Ошибка ("${file.name}"): ${message}`);
            }
        }
    };

    return (
        <div
            ref={paneRef}
            onMouseDown={onFocusPane}
            onDragLeave={handlePaneDragLeave}
            className="flex-1 flex flex-col min-w-0 min-h-0 h-full bg-[#121212] relative overflow-hidden"
        >
            <PaneTabBar
                tabs={leaf.tabs}
                activeTabId={leaf.activeTabId}
                isPaneActive={isPaneActive}
                canClosePane={canClosePane}
                canSplitRow={canSplitRow}
                canSplitColumn={canSplitColumn}
                isMaxPanes={isMaxPanes}
                isTopRightPane={isTopRightPane}
                isChatOpen={isChatOpen}
                isLinksPanelOpen={isLinksPanelOpen}
                isTabDropTarget={dropZone === 'tab'}
                notes={notesState.notes}
                isNoteDirty={notesState.isNoteDirty}
                onSelectTab={onSelectTab}
                onCloseTab={onCloseTab}
                onAddTab={onAddTab}
                onSplit={(dir) => onSplit(dir)}
                onClosePane={onClosePane}
                onToggleChat={onToggleChat}
                onToggleLinksPanel={onToggleLinksPanel}
                onTabBarDragOver={handleTabBarDragOver}
                onTabBarDrop={handleTabBarDrop}
            />

            <div
                ref={bodyRef}
                onDragOverCapture={handleBodyDragOver}
                onDropCapture={handleBodyDrop}
                className="flex-1 flex flex-col min-h-0 relative overflow-hidden"
            >
                <PaneDropOverlay zone={dropZone} />

                {note && noteId ? (
                    <>
                        <PaneHeader
                            folder={notesState.getNoteBreadcrumb(note)}
                            title={note.title}
                            isPaneActive={isPaneActive}
                            linkCount={getNoteLinkCount(noteId)}
                            onRename={(newTitle) => void notesState.renameNote(noteId, newTitle)}
                            onOpenLinkModal={() => onOpenLinkModal(noteId)}
                            onShowInGraph={() => onShowNoteInGraph(noteId)}
                        />
                        <RichNoteEditor
                            content={content}
                            onChangeContent={(val) => notesState.updateNoteContent(noteId, val)}
                            saveStatus={notesState.getSaveStatus(noteId)}
                            onSave={() => void notesState.saveNoteNow(noteId)}
                            onUndo={() => notesState.undoNote(noteId)}
                            onRedo={() => notesState.redoNote(noteId)}
                            canUndo={notesState.canUndoNote(noteId)}
                            canRedo={notesState.canRedoNote(noteId)}
                            activeNoteId={noteId}
                            isLoading={false}
                            onUploadFiles={(files) => void handleUploadFiles(files)}
                            isFileUploading={isOcrLoading}
                            onRecordVoice={() => onRecordVoice(leaf.id, noteId)}
                            isRecording={isRecording}
                            isVoiceLoading={isVoiceLoading}
                            isVoiceDisabled={isVoiceDisabled}
                            onDownloadError={(msg) =>
                                addMessage('assistant', `Ошибка скачивания: ${msg}`)
                            }
                        />
                    </>
                ) : (
                    <EmptyTabView
                        notes={
                            notesState.projectNotes.length > 0
                                ? notesState.projectNotes
                                : notesState.notes
                        }
                        onSelectNote={(selectedId) => onOpenNoteInPane(selectedId)}
                        onCreateNote={onCreateNoteInPane}
                    />
                )}
            </div>
        </div>
    );
}