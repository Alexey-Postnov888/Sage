import { FileText, X } from 'lucide-react';

interface PaneTabItemProps {
    title: string;
    isActive: boolean;
    isPaneActive: boolean;
    isDirty: boolean;
    onSelect: () => void;
    onClose: () => void;
}

export function PaneTabItem({
                                title,
                                isActive,
                                isPaneActive,
                                isDirty,
                                onSelect,
                                onClose,
                            }: PaneTabItemProps) {
    return (
        <div
            onClick={onSelect}
            onAuxClick={(e) => {
                if (e.button === 1) {
                    e.preventDefault();
                    e.stopPropagation();
                    onClose();
                }
            }}
            title={title}
            className={`group flex items-center gap-1.5 h-full px-3 max-w-[180px] min-w-[90px] border-r border-[#2a2a2a] cursor-pointer select-none text-xs transition-colors shrink-0 relative ${
                isActive
                    ? isPaneActive
                        ? 'bg-[#121212] text-gray-200'
                        : 'bg-[#141414] text-gray-400'
                    : 'bg-[#1a1a1a] text-gray-500 hover:bg-[#1f1f1f] hover:text-gray-300'
            }`}
        >
            {isActive && isPaneActive && (
                <div className="absolute top-0 left-0 right-0 h-[2px] bg-blue-500/70" />
            )}

            <FileText size={12} className="shrink-0 text-gray-500" />
            <span className="truncate flex-1">{title}</span>

            {isDirty && (
                <span
                    className="w-1.5 h-1.5 rounded-full bg-emerald-400/80 shrink-0 group-hover:hidden"
                    title="Есть несохранённые изменения"
                />
            )}

            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    onClose();
                }}
                title="Закрыть вкладку"
                className={`p-0.5 rounded hover:bg-[#2a2a2a] text-gray-500 hover:text-gray-200 transition-opacity shrink-0 ${
                    isActive
                        ? 'opacity-70 hover:opacity-100'
                        : 'opacity-0 group-hover:opacity-100'
                }`}
            >
                <X size={12} />
            </button>
        </div>
    );
}