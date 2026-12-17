import { useRef, useState, type RefObject } from 'react';
import { Send, Sparkles, Loader2, FileScan } from 'lucide-react';
import { VoiceRecorderButton } from '../common/VoiceRecorderButton';

interface ChatInputBarProps {
    onSendMessage: (text: string) => void;
    onSummarize: () => void;
    onOcrFile: (file: File) => void;
    onRecordVoice: () => void;
    isRecording: boolean;
    isVoiceLoading: boolean;
    isVoiceDisabled: boolean;
    isSummarizing: boolean;
    isOcrLoading: boolean;
    fileInputRef?: RefObject<HTMLInputElement | null>;
}

export function ChatInputBar({
                                 onSendMessage,
                                 onSummarize,
                                 onOcrFile,
                                 onRecordVoice,
                                 isRecording,
                                 isVoiceLoading,
                                 isVoiceDisabled,
                                 isSummarizing,
                                 isOcrLoading,
                                 fileInputRef,
                             }: ChatInputBarProps) {
    const [inputText, setInputText] = useState('');
    const internalFileInputRef = useRef<HTMLInputElement>(null);
    const inputRef = fileInputRef ?? internalFileInputRef;

    const handleSend = () => {
        if (inputText.trim()) {
            onSendMessage(inputText.trim());
            setInputText('');
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            onOcrFile(file);
            if (inputRef.current) inputRef.current.value = '';
        }
    };

    return (
        <div className="p-3 border-t border-[#2a2a2a] w-80 bg-[#181818]">
            <input
                type="file"
                accept=".jpeg,.jpg,.png,.pdf"
                ref={inputRef}
                onChange={handleFileChange}
                className="hidden"
            />
            <div className="flex items-center bg-[#121212] border border-[#333] rounded-md px-2 py-1.5 focus-within:border-gray-600 transition-colors">
                <input
                    type="text"
                    placeholder="Создать заметку..."
                    className="flex-1 bg-transparent text-sm text-gray-200 outline-none placeholder-gray-600"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                />
                <div className="flex items-center gap-1 ml-2 border-l border-[#333] pl-2">
                    <button
                        onClick={onSummarize}
                        disabled={isSummarizing}
                        className="text-gray-500 hover:text-purple-400 p-1 disabled:opacity-50"
                        title="Суммаризировать (Alt+S)"
                    >
                        {isSummarizing ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                    </button>
                    <button
                        onClick={() => inputRef.current?.click()}
                        disabled={isOcrLoading}
                        className="text-gray-500 hover:text-blue-400 p-1 disabled:opacity-50"
                        title="Распознать файл / OCR (Alt+O)"
                    >
                        {isOcrLoading ? <Loader2 size={16} className="animate-spin" /> : <FileScan size={16} />}
                    </button>

                    <VoiceRecorderButton
                        isRecording={isRecording}
                        isLoading={isVoiceLoading}
                        disabled={isVoiceDisabled}
                        onClick={onRecordVoice}
                        title="Создать голосовую заметку"
                    />

                    <button onClick={handleSend} className="text-gray-500 hover:text-blue-400 p-1" title="Отправить">
                        <Send size={16} />
                    </button>
                </div>
            </div>
        </div>
    );
}