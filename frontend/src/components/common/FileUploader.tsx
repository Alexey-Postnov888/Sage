import { useRef } from 'react';
import { Paperclip, Loader2 } from 'lucide-react';

interface FileUploaderProps {
    onSelectFile: (file: File) => void;
    isLoading?: boolean;
    responsiveLabel?: boolean;
}

export function FileUploader({
                                 onSelectFile,
                                 isLoading = false,
                                 responsiveLabel = false,
                             }: FileUploaderProps) {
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
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                title={isLoading ? 'Обработка...' : 'Прикрепить файл'}
                className={`flex items-center gap-1.5 py-1.5 text-xs font-medium text-gray-400 bg-[#2a2a2a] hover:bg-[#333] hover:text-gray-200 rounded transition-colors disabled:opacity-50 whitespace-nowrap ${
                    responsiveLabel ? 'px-2 @3xl:px-3' : 'px-3'
                }`}
            >
                {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Paperclip size={14} />}
                <span className={responsiveLabel ? 'hidden @3xl:inline' : ''}>
                    {isLoading ? 'Обработка...' : 'Прикрепить'}
                </span>
            </button>
        </div>
    );
}