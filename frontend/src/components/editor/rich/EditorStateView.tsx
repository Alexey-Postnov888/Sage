import { FileText, Loader2 } from 'lucide-react';

interface EditorStateViewProps {
    type: 'loading' | 'empty';
}

export function EditorStateView({ type }: EditorStateViewProps) {
    if (type === 'loading') {
        return (
            <div className="flex-1 h-full bg-[#121212] flex items-center justify-center gap-2 text-gray-500 text-sm">
                <Loader2 size={18} className="animate-spin" />
                <span>Загрузка...</span>
            </div>
        );
    }

    return (
        <div className="flex-1 h-full bg-[#121212] flex flex-col items-center justify-center gap-3 text-gray-500">
            <FileText size={32} className="text-gray-700" />
            <p className="text-sm">Выберите заметку слева или создайте новую (Alt+N)</p>
        </div>
    );
}