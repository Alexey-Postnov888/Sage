import { Mic, Loader2 } from 'lucide-react';

interface VoiceRecorderButtonProps {
    isRecording: boolean;
    isLoading?: boolean;
    disabled?: boolean;
    onClick: () => void;
    title?: string;
}

export function VoiceRecorderButton({
                                        isRecording,
                                        isLoading = false,
                                        disabled = false,
                                        onClick,
                                        title = 'Записать голос',
                                    }: VoiceRecorderButtonProps) {
    const isDisabled = isLoading || disabled;

    return (
        <button
            onClick={onClick}
            disabled={isDisabled}
            className={`flex items-center justify-center p-1.5 rounded transition-colors
        ${isRecording
                ? 'text-red-500 bg-red-500/10 animate-pulse'
                : 'text-gray-400 hover:text-gray-200 bg-transparent hover:bg-[#2a2a2a]'}
        ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            title={isLoading ? 'Распознавание речи...' : title}
        >
            {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Mic size={16} />}
        </button>
    );
}