import { useState } from 'react';
import { EditorHeader } from './EditorHeader';
import { NoteEditor } from './NoteEditor';
import { useNotes } from '../../hooks/useNotes';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import { useOcr } from '../../hooks/useOcr';
import { ocrApi, type UploadedFileData } from '../../api/contentService';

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
                                    addMessage
                                }: EditorContainerProps) {
    const { activeNoteId, activeNote, content, setContent, saveContent, renameNote } = notesState;
    const { isOcrLoading } = useOcr();

    const handleSaveNote = async () => {
        if (activeNoteId && activeNote) {
            await saveContent(activeNoteId, content, activeNote.title);
            addMessage('assistant', 'Заметка сохранена!');
        }
    };

    const handleEditorRecordVoice = async () => {
        if (!activeNoteId || !activeNote) return;
        try {
            if (!voice.isRecording) {
                await voice.toggleRecording();
            } else {
                const text = await voice.stopAndRecognize();
                if (text) {
                    const newContent = content ? `${content}\n\n${text}` : text;
                    setContent(newContent);
                    await saveContent(activeNoteId, newContent, activeNote.title);
                    addMessage('assistant', 'Текст добавлен в заметку.');
                }
            }
        } catch (e) {
            addMessage('assistant', 'Ошибка записи голоса.');
        }
    };

    const handleFileUploaded = async (fileData: UploadedFileData) => {
        if (!activeNoteId || !activeNote) return;

        const downloadUrl = `/api/files/download/${fileData.id}`;
        const markdownLink = `\n\n📎 [Скачать файл: ${fileData.filename}](${downloadUrl})`;

        let finalContent = content + markdownLink;
        setContent(finalContent);

        const ocrExtensions = ['.jpeg', '.jpg', '.png', '.pdf'];
        const ext = `.${fileData.extension.toLowerCase()}`;

        if (ocrExtensions.includes(ext)) {
            addMessage('assistant', `Файл "${fileData.filename}" прикреплен. Запускаю распознавание...`);
            try {
                const recognizedText = await ocrApi.recognize({
                    noteId: activeNoteId,
                    fileId: fileData.id,
                    bucketName: fileData.bucket,
                    objectKey: fileData.key
                });

                if (recognizedText) {
                    finalContent += `\n\n### 📝 Распознанный текст:\n${recognizedText}`;
                    setContent(finalContent);
                    addMessage('assistant', 'Текст успешно распознан и добавлен!');
                } else {
                    addMessage('assistant', 'Текст не найден.');
                }
            } catch (error) {
                addMessage('assistant', 'Ошибка при распознавании.');
            }
        } else {
            addMessage('assistant', `Файл "${fileData.filename}" прикреплен.`);
        }

        await saveContent(activeNoteId, finalContent, activeNote.title);
        addMessage('assistant', 'Изменения сохранены.');
    };

    return (
        <div className="flex-1 flex flex-col relative h-full">
            <EditorHeader
                title={activeNote?.title || ''}
                onRename={(newTitle) => activeNoteId && void renameNote(activeNoteId, newTitle)}
                onToggleChat={onToggleChat}
                isChatOpen={isChatOpen}
            />
            <NoteEditor
                content={content}
                onChangeContent={setContent}
                onSave={handleSaveNote}
                activeNoteId={activeNoteId}
                onFileUploaded={handleFileUploaded}
                onRecordVoice={handleEditorRecordVoice}
                isRecording={voice.isRecording}
            />
        </div>
    );
}