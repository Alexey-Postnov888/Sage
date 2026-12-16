import { EditorHeader } from './EditorHeader';
import { RichNoteEditor } from './rich/RichNoteEditor';
import { useNotes } from '../../hooks/useNotes';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import { useOcr, buildAttachmentMarkdown } from '../../hooks/useOcr';

interface EditorContainerProps {
    notesState: ReturnType<typeof useNotes>;
    isChatOpen: boolean;
    onToggleChat: () => void;
    voice: ReturnType<typeof useVoiceRecorder>;
    addMessage: (role: 'user' | 'assistant', text: string) => void;
}

export function EditorContainer({
                                    notesState,
                                    isChatOpen,
                                    onToggleChat,
                                    voice,
                                    addMessage,
                                }: EditorContainerProps) {
    const {
        activeNoteId, activeNote, content, updateContent,
        undo, redo, canUndo, canRedo, saveContent, renameNote, isLoading,
    } = notesState;
    const { isOcrLoading, uploadAndRecognize } = useOcr();

    const isEditorRecording = voice.isRecording && voice.activeTarget === 'editor';
    const isEditorVoiceLoading = voice.isRecognizing && voice.activeTarget === 'editor';
    const isEditorVoiceDisabled = voice.activeTarget !== null && voice.activeTarget !== 'editor';

    const handleSaveNote = async () => {
        if (!activeNoteId || !activeNote) return;
        const saved = await saveContent(activeNoteId, content, activeNote.title);
        if (saved) {
            addMessage('assistant', 'Заметка сохранена!');
        }
    };

    const handleEditorRecordVoice = async () => {
        if (!activeNoteId || !activeNote || isEditorVoiceDisabled) return;

        try {
            if (!isEditorRecording) {
                await voice.startRecording('editor');
            } else {
                const text = await voice.stopAndRecognize();
                if (text.trim()) {
                    const newContent = content ? `${content}\n\n${text.trim()}` : text.trim();
                    updateContent(newContent, true);
                    const saved = await saveContent(activeNoteId, newContent, activeNote.title);
                    if (saved) {
                        addMessage('assistant', 'Текст добавлен в заметку.');
                    }
                } else {
                    addMessage('assistant', 'Речь не распознана или запись слишком короткая.');
                }
            }
        } catch (e: unknown) {
            const message = e instanceof Error ? e.message : 'Ошибка записи голоса.';
            addMessage('assistant', message);
        }
    };

    const handleUploadFile = async (file: File) => {
        if (!activeNoteId || !activeNote) return;

        addMessage('assistant', `Загружаю файл "${file.name}"...`);

        try {
            const { fileData, text, isOcrSupported, ocrError } = await uploadAndRecognize(file, activeNoteId);

            if (!fileData) {
                addMessage('assistant', 'Ошибка: не удалось получить данные загруженного файла.');
                return;
            }

            const attachmentMarkdown = buildAttachmentMarkdown(fileData, text);
            const finalContent = content ? `${content}\n\n${attachmentMarkdown}` : attachmentMarkdown;

            updateContent(finalContent, true);
            const saved = await saveContent(activeNoteId, finalContent, activeNote.title);
            if (!saved) return;

            if (ocrError) {
                addMessage('assistant', `Файл "${fileData.filename}" прикреплен и сохранен, но OCR завершился с ошибкой: ${ocrError}`);
            } else if (isOcrSupported && text) {
                addMessage('assistant', `Файл "${fileData.filename}" прикреплен, текст распознан и сохранен.`);
            } else if (isOcrSupported) {
                addMessage('assistant', `Файл "${fileData.filename}" прикреплен и сохранен, но текст на нем не найден.`);
            } else {
                addMessage('assistant', `Файл "${fileData.filename}" прикреплен и сохранен.`);
            }
        } catch (e: unknown) {
            const message = e instanceof Error ? e.message : 'Не удалось загрузить файл.';
            addMessage('assistant', `Ошибка: ${message}`);
        }
    };

    return (
        <div className="flex-1 flex flex-col relative h-full">
            <EditorHeader
                title={activeNote?.title || ''}
                onRename={(newTitle) => activeNoteId && void renameNote(activeNoteId, newTitle)}
                onToggleChat={onToggleChat}
                isChatOpen={isChatOpen}
            />
            <RichNoteEditor
                content={content}
                onChangeContent={updateContent}
                onSave={() => void handleSaveNote()}
                onUndo={undo}
                onRedo={redo}
                canUndo={canUndo}
                canRedo={canRedo}
                activeNoteId={activeNoteId}
                isLoading={isLoading}
                onUploadFile={(file) => void handleUploadFile(file)}
                isFileUploading={isOcrLoading}
                onRecordVoice={() => void handleEditorRecordVoice()}
                isRecording={isEditorRecording}
                isVoiceLoading={isEditorVoiceLoading}
                isVoiceDisabled={isEditorVoiceDisabled}
            />
        </div>
    );
}