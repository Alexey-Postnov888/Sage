import { AlertCircle, Check, Loader2, Save } from 'lucide-react';
import type { SaveStatus } from '../../../hooks/useAutoSave';

interface SaveStatusButtonProps {
    status: SaveStatus;
    onSave: () => void;
}

export function SaveStatusButton({ status, onSave }: SaveStatusButtonProps) {
    const isSaving = status === 'saving';
    const isError = status === 'error';
    const isSaved = status === 'saved';
    const isUnsaved = status === 'unsaved';

    const styleClass = isSaving
        ? 'text-gray-400 bg-[#242424] cursor-default'
        : isError
            ? 'text-red-400 bg-red-500/10 hover:bg-red-500/20'
            : isSaved
                ? 'text-emerald-400 bg-emerald-400/15 hover:bg-emerald-400/20'
                : isUnsaved
                    ? 'text-emerald-400 bg-emerald-400/20 hover:bg-emerald-400/30'
                    : 'text-emerald-400 bg-emerald-400/10 hover:bg-emerald-400/20';

    const title = isSaving
        ? 'Сохранение изменений...'
        : isError
            ? 'Ошибка сохранения. Нажмите, чтобы повторить (Ctrl+S)'
            : isSaved
                ? 'Изменения сохранены'
                : isUnsaved
                    ? 'Есть несохранённые изменения (Ctrl+S)'
                    : 'Сохранить заметку (Ctrl+S)';

    const label = isSaving
        ? 'Сохранение...'
        : isError
            ? 'Повторить'
            : isSaved
                ? 'Сохранено'
                : 'Сохранить';

    const icon = isSaving ? (
        <Loader2 size={14} className="animate-spin shrink-0" />
    ) : isError ? (
        <AlertCircle size={14} className="shrink-0" />
    ) : isSaved ? (
        <Check size={14} className="shrink-0" />
    ) : (
        <Save size={14} className="shrink-0" />
    );

    return (
        <button
            type="button"
            disabled={isSaving}
            onClick={onSave}
            title={title}
            className={`flex items-center justify-center gap-1.5 h-7 w-8 @3xl:w-32 text-xs font-medium rounded transition-colors duration-200 whitespace-nowrap shrink-0 ${styleClass}`}
        >
            {icon}
            <span className="hidden @3xl:inline">{label}</span>
        </button>
    );
}