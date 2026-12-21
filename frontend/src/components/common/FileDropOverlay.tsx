import { Upload } from 'lucide-react';

interface FileDropOverlayProps {
    isVisible: boolean;
    title?: string;
    subtitle?: string;
}

export function FileDropOverlay({
                                    isVisible,
                                    title = 'Отпустите файл, чтобы прикрепить к заметке',
                                    subtitle = 'Изображения (PNG, JPG) и PDF будут автоматически распознаны (OCR)',
                                }: FileDropOverlayProps) {
    if (!isVisible) return null;

    return (
        <div className="pointer-events-none absolute inset-3 z-30 flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-blue-500/60 bg-[#121212]/90 backdrop-blur-[2px] px-4 animate-in">
        <div className="p-3 rounded-full bg-blue-500/10 text-blue-400">
        <Upload size={24} />
    </div>
    <div className="text-center">
    <p className="text-sm font-medium text-gray-200">{title}</p>
        <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
        </div>
        </div>
);
}