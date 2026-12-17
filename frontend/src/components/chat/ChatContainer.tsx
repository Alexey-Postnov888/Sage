import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { ChatPanel } from './ChatPanel';
import { useChat } from '../../hooks/useChat';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import { useAssistant } from '../../hooks/useAssistant';
import { useNotes } from '../../hooks/useNotes';
import { useOcr, buildAttachmentMarkdown } from '../../hooks/useOcr';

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
    voiceFolderId: string | null;
    onResetVoiceFolderId: () => void;
    onOpenNote: (noteId: string) => void;
}

export const ChatContainer = forwardRef<ChatContainerHandle, ChatContainerProps>(
    function ChatContainer(
        { isOpen, onClose, notesState, voice, chat, voiceFolderId, onResetVoiceFolderId, onOpenNote },
        ref
    ) {
        const { notes, defaultFolderId, createNote, saveContent } = notesState;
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
                    onResetVoiceFolderId();
                    await voice.startRecording('chat');
                } else {
                    const text = await voice.stopAndRecognize();
                    const targetFolderId = voiceFolderId ?? defaultFolderId ?? '';
                    onResetVoiceFolderId();

                    if (text.trim()) {
                        await chat.sendMessage(text.trim(), targetFolderId);
                    } else {
                        chat.addMessage('assistant', 'Речь не распознана или запись слишком короткая.');
                    }
                }
            } catch (e: unknown) {
                onResetVoiceFolderId();
                const message = e instanceof Error ? e.message : 'Ошибка записи голоса.';
                chat.addMessage('assistant', message);
            }
        };

        const handleOcrFilesFromChat = async (files: File[]) => {
            if (files.length === 0 || isOcrBusy) return;

            const userLabel =
                files.length === 1
                    ? `Распознать файл: ${files[0].name}`
                    : `Обработать файлы (${files.length} шт.): ${files.map((f) => f.name).join(', ')}`;

            chat.addMessage('user', userLabel);
            chat.addMessage('assistant', 'Создаю новую заметку и обрабатываю файлы...');
            setIsCreatingOcrNote(true);

            try {
                const baseTitle = 'Новая заметка';
                let finalTitle = baseTitle;
                let counter = 1;
                while (notes.some((n) => n.title === finalTitle)) {
                    finalTitle = `${baseTitle} (${counter})`;
                    counter++;
                }

                const newNote = await createNote(finalTitle, defaultFolderId, '', { select: false });
                if (!newNote) {
                    chat.addMessage('assistant', 'Ошибка: не удалось создать заметку.');
                    return;
                }

                onOpenNote(newNote.id);

                let finalContent = '';

                for (const file of files) {
                    const { fileData, text, isOcrSupported, ocrError } = await uploadAndRecognize(file, newNote.id);
                    if (!fileData) {
                        chat.addMessage('assistant', `Ошибка: файл "${file.name}" не найден на сервере.`);
                        continue;
                    }

                    const attachmentMarkdown = buildAttachmentMarkdown(fileData, text);
                    finalContent = finalContent
                        ? `${finalContent}\n\n${attachmentMarkdown}`
                        : attachmentMarkdown;

                    await saveContent(newNote.id, finalContent, finalTitle);

                    if (ocrError) {
                        chat.addMessage('assistant', `Файл "${fileData.filename}" добавлен в "${finalTitle}", но OCR завершился с ошибкой: ${ocrError}`);
                    } else if (isOcrSupported && text) {
                        chat.addMessage('assistant', `Текст из "${fileData.filename}" распознан и сохранён в заметке "${finalTitle}"!`);
                    } else if (isOcrSupported) {
                        chat.addMessage('assistant', `Файл "${fileData.filename}" добавлен в "${finalTitle}", но текст не найден.`);
                    } else {
                        chat.addMessage('assistant', `Файл "${fileData.filename}" прикреплён в заметке "${finalTitle}".`);
                    }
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
                onSendMessage={(text) => void chat.sendMessage(text, defaultFolderId ?? '')}
                onSummarize={() => void handleSummarizeAction()}
                onRecordVoice={handleChatRecordVoice}
                onOcrFiles={(files) => void handleOcrFilesFromChat(files)}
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