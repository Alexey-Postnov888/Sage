import type { RefObject } from 'react';
import { X, Bot } from 'lucide-react';
import type { ChatMessage } from '../../types';
import { useFileDrop } from '../../hooks/useFileDrop';
import { FileDropOverlay } from '../common/FileDropOverlay';
import { ChatMessagesList } from './ChatMessagesList';
import { ChatInputBar } from './ChatInputBar';

interface ChatPanelProps {
    isOpen: boolean;
    onClose: () => void;
    messages: ChatMessage[];
    onSendMessage: (text: string) => void;
    onSummarize: () => void;
    onRecordVoice: () => void;
    onOcrFiles: (files: File[]) => void;
    isRecording: boolean;
    isVoiceLoading: boolean;
    isVoiceDisabled: boolean;
    isSummarizing: boolean;
    isOcrLoading: boolean;
    ocrInputRef?: RefObject<HTMLInputElement | null>;
}

export function ChatPanel({
                              isOpen,
                              onClose,
                              messages,
                              onSendMessage,
                              onSummarize,
                              onRecordVoice,
                              onOcrFiles,
                              isRecording,
                              isVoiceLoading,
                              isVoiceDisabled,
                              isSummarizing,
                              isOcrLoading,
                              ocrInputRef,
                          }: ChatPanelProps) {
    const { isDragging, dragHandlers } = useFileDrop({
        onFilesDrop: onOcrFiles,
        disabled: !isOpen || isOcrLoading,
    });

    return (
        <div
            {...dragHandlers}
            className={`relative h-full bg-[#181818] border-l border-[#2a2a2a] transition-all duration-300 ease-in-out overflow-hidden flex flex-col shadow-2xl z-20
      ${isOpen ? 'w-80' : 'w-0'}`}
        >
            <FileDropOverlay
                isVisible={isOpen && isDragging}
                title="Отпустите файл в чат"
                subtitle="Создастся новая заметка, а изображения и PDF распознаются через OCR"
            />

            <div className="p-4 border-b border-[#2a2a2a] flex justify-between items-center w-80 bg-[#1e1e1e]">
                <h3 className="text-gray-200 font-medium text-sm flex items-center gap-2">
                    <Bot size={16} className="text-gray-400" /> Ассистент
                </h3>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-300 transition-colors">
                    <X size={18} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto w-80 p-4 space-y-4 custom-scrollbar">
                <ChatMessagesList messages={messages} />
            </div>

            <ChatInputBar
                onSendMessage={onSendMessage}
                onSummarize={onSummarize}
                onOcrFile={(file) => onOcrFiles([file])}
                onRecordVoice={onRecordVoice}
                isRecording={isRecording}
                isVoiceLoading={isVoiceLoading}
                isVoiceDisabled={isVoiceDisabled}
                isSummarizing={isSummarizing}
                isOcrLoading={isOcrLoading}
                fileInputRef={ocrInputRef}
            />
        </div>
    );
}