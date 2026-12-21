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
        const { defaultFolderId, activeNote, getNoteContent, saveContent } = notesState;
        const { summarizeText, isSummarizing } = useAssistant();
        const { isOcrLoading, uploadAndRecognize } = useOcr();
        const [isApplyingOcr, setIsApplyingOcr] = useState(false);
        const ocrInputRef = useRef<HTMLInputElement>(null);

        const isOcrBusy = isApplyingOcr || isOcrLoading;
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

            if (!activeNote) {
                chat.addMessage('assistant', 'Откройте заметку, чтобы добавить в неё распознанный текст.');
                return;
            }

            const targetNote = activeNote;
            const userLabel =
                files.length === 1
                    ? `Распознать файл: ${files[0].name}`
                    : `Обработать файлы (${files.length} шт.): ${files.map((f) => f.name).join(', ')}`;

            chat.addMessage('user', userLabel);
            chat.addMessage('assistant', `Обрабатываю файлы для заметки "${targetNote.title}"...`);
            setIsApplyingOcr(true);

            try {
                onOpenNote(targetNote.id);

                let finalContent = getNoteContent(targetNote.id);

                for (const file of files) {
                    const { fileData, text, isOcrSupported, ocrError } = await uploadAndRecognize(file, targetNote.id);
                    if (!fileData) {
                        chat.addMessage('assistant', `Ошибка: файл "${file.name}" не найден на сервере.`);
                        continue;
                    }

                    const attachmentMarkdown = buildAttachmentMarkdown(fileData, text);
                    finalContent = finalContent.trim()
                        ? `${finalContent}\n\n${attachmentMarkdown}`
                        : attachmentMarkdown;

                    await saveContent(targetNote.id, finalContent, targetNote.title);

                    if (ocrError) {
                        chat.addMessage('assistant', `Файл "${fileData.filename}" добавлен в "${targetNote.title}", но OCR завершился с ошибкой: ${ocrError}`);
                    } else if (isOcrSupported && text) {
                        chat.addMessage('assistant', `Текст из "${fileData.filename}" распознан и добавлен в заметку "${targetNote.title}"!`);
                    } else if (isOcrSupported) {
                        chat.addMessage('assistant', `Файл "${fileData.filename}" добавлен в "${targetNote.title}", но текст не найден.`);
                    } else {
                        chat.addMessage('assistant', `Файл "${fileData.filename}" прикреплён в заметке "${targetNote.title}".`);
                    }
                }
            } catch (e: unknown) {
                const message = e instanceof Error ? e.message : 'Неизвестная ошибка';
                chat.addMessage('assistant', `Ошибка: ${message}`);
            } finally {
                setIsApplyingOcr(false);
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