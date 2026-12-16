import { useState } from 'react';
import { ChatPanel } from './ChatPanel';
import { useChat } from '../../hooks/useChat';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import { useAssistant } from '../../hooks/useAssistant';
import { useNotes } from '../../hooks/useNotes';
import { ROOT_FOLDER_NAME } from '../../api/constants';
import { filesApi, notesApi, projectsApi, ocrApi, type UploadedFileData } from '../../api/contentService';

interface ChatContainerProps {
    isOpen: boolean;
    onClose: () => void;
    notesState: ReturnType<typeof useNotes>;
    voice: ReturnType<typeof useVoiceRecorder>;
    chat: ReturnType<typeof useChat>;
    voiceFolder: string;
    onResetVoiceFolder: () => void;
}

export function ChatContainer({
                                  isOpen,
                                  onClose,
                                  notesState,
                                  voice,
                                  chat,
                                  voiceFolder,
                                  onResetVoiceFolder,
                              }: ChatContainerProps) {
    const { notes, fetchData, setActiveNoteId, setContent } = notesState;
    const { summarizeText, isSummarizing } = useAssistant();
    const [isOcrLoading, setIsOcrLoading] = useState(false);

    const isChatRecording = voice.isRecording && voice.activeTarget === 'chat';
    const isChatVoiceLoading = voice.isRecognizing && voice.activeTarget === 'chat';
    const isChatVoiceDisabled = voice.activeTarget !== null && voice.activeTarget !== 'chat';

    const handleSummarizeAction = async () => {
        if (!notesState.content || notesState.content.trim().length < 10) {
            chat.addMessage('assistant', 'Текст слишком короткий для суммаризации.');
            return;
        }
        chat.addMessage('user', 'Суммировать текущую заметку');
        try {
            const result = await summarizeText(notesState.content);
            chat.addMessage('assistant', `Краткое содержание:\n\n${result}`);
        } catch (e: unknown) {
            const message = e instanceof Error ? e.message : 'Неизвестная ошибка';
            chat.addMessage('assistant', `Ошибка: ${message}`);
        }
    };

    const handleChatRecordVoice = async () => {
        if (isChatVoiceDisabled) return;

        try {
            if (!isChatRecording) {
                onResetVoiceFolder();
                await voice.startRecording('chat');
            } else {
                const text = await voice.stopAndRecognize();
                const targetFolder = voiceFolder;
                onResetVoiceFolder();

                if (text.trim()) {
                    await chat.sendMessage(text.trim(), targetFolder);
                } else {
                    chat.addMessage('assistant', 'Речь не распознана или запись слишком короткая.');
                }
            }
        } catch (e: unknown) {
            onResetVoiceFolder();
            const message = e instanceof Error ? e.message : 'Ошибка записи голоса.';
            chat.addMessage('assistant', message);
        }
    };

    const handleOcrFromChat = async (file: File) => {
        chat.addMessage('user', `Распознать файл: ${file.name}`);
        chat.addMessage('assistant', 'Создаю новую заметку для файла...');
        setIsOcrLoading(true);

        try {
            const allProjects = await projectsApi.getAll();
            const rootProject = allProjects.find((p) => p.title === ROOT_FOLDER_NAME);
            if (!rootProject) {
                chat.addMessage('assistant', 'Ошибка: Папка root не найдена');
                return;
            }

            const baseTitle = 'Новая заметка';
            let finalTitle = baseTitle;
            let counter = 1;
            while (notes.some((n) => n.title === finalTitle)) {
                finalTitle = `${baseTitle} (${counter})`;
                counter++;
            }

            await notesApi.create(rootProject.id, finalTitle, '');
            await fetchData();
            await new Promise((resolve) => setTimeout(resolve, 500));

            const allNotes = await notesApi.getAll();
            const newNote = allNotes.find((n) => n.title === finalTitle);
            if (!newNote) {
                chat.addMessage('assistant', 'Ошибка: Не удалось найти созданную заметку');
                return;
            }

            setActiveNoteId(newNote.id);
            setContent('');
            chat.addMessage('assistant', `Заметка "${finalTitle}" создана. Загружаю файл...`);

            await filesApi.upload(newNote.id, file);
            const allFiles = await filesApi.getAllFilesInfo();
            const noteFiles = allFiles.filter((f) => f.noteId === newNote.id);
            noteFiles.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            const uploadedFile = noteFiles[0];

            if (!uploadedFile) {
                chat.addMessage('assistant', 'Ошибка: Файл не найден на сервере');
                return;
            }

            const fileData: UploadedFileData = {
                id: uploadedFile.id,
                filename: `${uploadedFile.filename}.${uploadedFile.extension}`,
                bucket: uploadedFile.bucket,
                key: uploadedFile.key,
                extension: uploadedFile.extension,
            };

            const downloadUrl = `/api/files/download/${fileData.id}`;
            let finalContent = `\n\n📎 [Скачать файл: ${fileData.filename}](${downloadUrl})`;

            const ocrExtensions = ['.jpeg', '.jpg', '.png', '.pdf'];
            const ext = `.${fileData.extension.toLowerCase()}`;

            if (ocrExtensions.includes(ext)) {
                const recognizedText = await ocrApi.recognize({
                    noteId: newNote.id,
                    fileId: fileData.id,
                    bucketName: fileData.bucket,
                    objectKey: fileData.key,
                });
                if (recognizedText) {
                    finalContent += `\n\n### 📝 Распознанный текст:\n${recognizedText}`;
                }
            }

            await notesState.saveContent(newNote.id, finalContent, finalTitle);
            setContent(finalContent);
            chat.addMessage('assistant', 'Текст успешно распознан и сохранен в заметке!');
        } catch (e: unknown) {
            const message = e instanceof Error ? e.message : 'Неизвестная ошибка';
            chat.addMessage('assistant', `Ошибка: ${message}`);
        } finally {
            setIsOcrLoading(false);
        }
    };

    return (
        <ChatPanel
            isOpen={isOpen}
            onClose={onClose}
            messages={chat.messages}
            onSendMessage={(text) => void chat.sendMessage(text, ROOT_FOLDER_NAME)}
            onSummarize={handleSummarizeAction}
            onRecordVoice={handleChatRecordVoice}
            onOcrFile={handleOcrFromChat}
            isRecording={isChatRecording}
            isVoiceLoading={isChatVoiceLoading}
            isVoiceDisabled={isChatVoiceDisabled}
            isSummarizing={isSummarizing}
            isOcrLoading={isOcrLoading}
        />
    );
}