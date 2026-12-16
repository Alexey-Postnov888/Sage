import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { ChatPanel } from './ChatPanel';
import { useChat } from '../../hooks/useChat';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import { useAssistant } from '../../hooks/useAssistant';
import { useNotes } from '../../hooks/useNotes';
import { useOcr, buildAttachmentMarkdown } from '../../hooks/useOcr';
import { ROOT_FOLDER_NAME } from '../../api/constants';

export interface ChatContainerHandle {
    triggerSummarize: () => void;
    triggerOcr: () => void;
}

interface ChatContainerProps {
    isOpen: boolean;
    onClose: () => void;
    notesState: ReturnType<typeof useNotes>;
    voice: ReturnType<typeof useVoiceRecorder>;
    chat: ReturnType<typeof useChat>;
    voiceFolder: string;
    onResetVoiceFolder: () => void;
}

export const ChatContainer = forwardRef<ChatContainerHandle, ChatContainerProps>(
    function ChatContainer(
        { isOpen, onClose, notesState, voice, chat, voiceFolder, onResetVoiceFolder },
        ref
    ) {
        const { notes, createNote, saveContent, setContent } = notesState;
        const { summarizeText, isSummarizing } = useAssistant();
        const { isOcrLoading, uploadAndRecognize } = useOcr();
        const [isCreatingOcrNote, setIsCreatingOcrNote] = useState(false);
        const ocrInputRef = useRef<HTMLInputElement>(null);

        const isOcrBusy = isCreatingOcrNote || isOcrLoading;
        const isChatRecording = voice.isRecording && voice.activeTarget === 'chat';
        const isChatVoiceLoading = voice.isRecognizing && voice.activeTarget === 'chat';
        const isChatVoiceDisabled = voice.activeTarget !== null && voice.activeTarget !== 'chat';

        const handleSummarizeAction = async () => {
            if (isSummarizing) return;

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

        useImperativeHandle(ref, () => ({
            triggerSummarize: () => {
                void handleSummarizeAction();
            },
            triggerOcr: () => {
                if (!isOcrBusy) {
                    ocrInputRef.current?.click();
                }
            },
        }));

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
            chat.addMessage('assistant', 'Создаю новую заметку и обрабатываю файл...');
            setIsCreatingOcrNote(true);

            try {
                const baseTitle = 'Новая заметка';
                let finalTitle = baseTitle;
                let counter = 1;
                while (notes.some((n) => n.title === finalTitle)) {
                    finalTitle = `${baseTitle} (${counter})`;
                    counter++;
                }

                const newNote = await createNote(finalTitle, ROOT_FOLDER_NAME, '', { select: true });
                if (!newNote) {
                    chat.addMessage('assistant', 'Ошибка: не удалось создать заметку.');
                    return;
                }

                const { fileData, text, isOcrSupported, ocrError } = await uploadAndRecognize(file, newNote.id);
                if (!fileData) {
                    chat.addMessage('assistant', 'Ошибка: файл не найден на сервере.');
                    return;
                }

                const finalContent = buildAttachmentMarkdown(fileData, text);
                await saveContent(newNote.id, finalContent, finalTitle);
                setContent(finalContent);

                if (ocrError) {
                    chat.addMessage('assistant', `Заметка "${finalTitle}" создана, но OCR завершился с ошибкой: ${ocrError}`);
                } else if (isOcrSupported && text) {
                    chat.addMessage('assistant', `Текст распознан и сохранен в заметке "${finalTitle}"!`);
                } else if (isOcrSupported) {
                    chat.addMessage('assistant', `Заметка "${finalTitle}" создана, но текст на файле не найден.`);
                } else {
                    chat.addMessage('assistant', `Файл прикреплен в заметке "${finalTitle}".`);
                }
            } catch (e: unknown) {
                const message = e instanceof Error ? e.message : 'Неизвестная ошибка';
                chat.addMessage('assistant', `Ошибка: ${message}`);
            } finally {
                setIsCreatingOcrNote(false);
            }
        };

        return (
            <ChatPanel
                isOpen={isOpen}
                onClose={onClose}
                messages={chat.messages}
                onSendMessage={(text) => void chat.sendMessage(text, ROOT_FOLDER_NAME)}
                onSummarize={() => void handleSummarizeAction()}
                onRecordVoice={handleChatRecordVoice}
                onOcrFile={(file) => void handleOcrFromChat(file)}
                isRecording={isChatRecording}
                isVoiceLoading={isChatVoiceLoading}
                isVoiceDisabled={isChatVoiceDisabled}
                isSummarizing={isSummarizing}
                isOcrLoading={isOcrBusy}
                ocrInputRef={ocrInputRef}
            />
        );
    }
);