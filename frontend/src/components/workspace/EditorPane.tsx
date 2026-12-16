import { useState, type DragEvent } from 'react';
import { RichNoteEditor } from '../editor/rich/RichNoteEditor';
import { PaneTabBar } from './PaneTabBar';
import { PaneHeader } from './PaneHeader';
import { EmptyTabView } from './EmptyTabView';
import { useNotes } from '../../hooks/useNotes';
import { useOcr, buildAttachmentMarkdown } from '../../hooks/useOcr';
import { NOTE_DRAG_MIME } from '../../hooks/useNoteDragAndDrop';
import type { LeafNode, SplitDirection } from '../../utils/layoutTree';

interface EditorPaneProps {
    leaf: LeafNode;
    isPaneActive: boolean;
    canClosePane: boolean;
    isTopRightPane: boolean;
    isChatOpen: boolean;
    notesState: ReturnType<typeof useNotes>;
    isRecording: boolean;
    isVoiceLoading: boolean;
    isVoiceDisabled: boolean;
    onFocusPane: () => void;
    onSelectTab: (tabId: string) => void;
    onCloseTab: (tabId: string) => void;
    onAddTab: () => void;
    onSplit: (direction: SplitDirection) => void;
    onClosePane: () => void;
    onToggleChat: () => void;
    onOpenNoteInPane: (noteId: string, options?: { newTab?: boolean }) => void;
    onCreateNoteInPane: () => void;
    onRecordVoice: (paneId: string, noteId: string) => void;
    addMessage: (role: 'user' | 'assistant', text: string) => void;
}

export function EditorPane({
                               leaf,
                               isPaneActive,
                               canClosePane,
                               isTopRightPane,
                               isChatOpen,
                               notesState,
                               isRecording,
                               isVoiceLoading,
                               isVoiceDisabled,
                               onFocusPane,
                               onSelectTab,
                               onCloseTab,
                               onAddTab,
                               onSplit,
                               onClosePane,
                               onToggleChat,
                               onOpenNoteInPane,
                               onCreateNoteInPane,
                               onRecordVoice,
                               addMessage,
                           }: EditorPaneProps) {
    const [isNoteDragOver, setIsNoteDragOver] = useState(false);
    const { isOcrLoading, uploadAndRecognize } = useOcr();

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
                const { fileData, text, isOcrSupported, ocrError } = await uploadAndRecognize(file, noteId);

                if (!fileData) {
                    addMessage('assistant', `Ошибка: не удалось получить данные файла "${file.name}".`);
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
                const message = e instanceof Error ? e.message : 'Не удалось загрузить файл.';
                addMessage('assistant', `Ошибка ("${file.name}"): ${message}`);
            }
        }
    };

    const handleDragOver = (e: DragEvent) => {
        if (!Array.from(e.dataTransfer.types).includes(NOTE_DRAG_MIME)) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'copy';
        if (!isNoteDragOver) setIsNoteDragOver(true);
    };

    const handleDragLeave = (e: DragEvent) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsNoteDragOver(false);
        }
    };

    const handleDrop = (e: DragEvent) => {
        if (!Array.from(e.dataTransfer.types).includes(NOTE_DRAG_MIME)) return;
        e.preventDefault();
        e.stopPropagation();
        setIsNoteDragOver(false);

        const droppedNoteId = e.dataTransfer.getData(NOTE_DRAG_MIME);
        if (droppedNoteId) {
            onOpenNoteInPane(droppedNoteId, { newTab: true });
        }
    };

    return (
        <div
            onMouseDown={onFocusPane}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`flex-1 flex flex-col min-w-0 min-h-0 h-full bg-[#121212] relative overflow-hidden ${
                isNoteDragOver ? 'ring-2 ring-inset ring-blue-500/60' : ''
            }`}
        >
            <PaneTabBar
                tabs={leaf.tabs}
                activeTabId={leaf.activeTabId}
                isPaneActive={isPaneActive}
                canClosePane={canClosePane}
                isTopRightPane={isTopRightPane}
                isChatOpen={isChatOpen}
                notes={notesState.notes}
                isNoteDirty={notesState.isNoteDirty}
                onSelectTab={onSelectTab}
                onCloseTab={onCloseTab}
                onAddTab={onAddTab}
                onSplit={onSplit}
                onClosePane={onClosePane}
                onToggleChat={onToggleChat}
            />

            {note && noteId ? (
                <>
                    <PaneHeader
                        folder={note.folder}
                        title={note.title}
                        isPaneActive={isPaneActive}
                        onRename={(newTitle) => void notesState.renameNote(noteId, newTitle)}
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
                        onDownloadError={(msg) => addMessage('assistant', `Ошибка скачивания: ${msg}`)}
                    />
                </>
            ) : (
                <EmptyTabView
                    notes={notesState.notes}
                    onSelectNote={(selectedId) => onOpenNoteInPane(selectedId)}
                    onCreateNote={onCreateNoteInPane}
                />
            )}
        </div>
    );
}