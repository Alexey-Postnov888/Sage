import { useRef } from 'react';
import { Paperclip, Loader2 } from 'lucide-react';

interface FileUploaderProps {
    onSelectFile: (file: File) => void;
    isLoading?: boolean;
}

export function FileUploader({ onSelectFile, isLoading = false }: FileUploaderProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        onSelectFile(file);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    return (
        <div>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
            <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-gray-400 bg-[#2a2a2a] hover:bg-[#333] rounded transition-colors disabled:opacity-50"
            >
                {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Paperclip size={14} />}
                {isLoading ? 'Обработка...' : 'Прикрепить'}
            </button>
        </div>
    );
}