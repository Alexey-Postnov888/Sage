import { useEffect, useRef, useState } from 'react';
import { Folder, Link2, Network } from 'lucide-react';

interface PaneHeaderProps {
    folder: string;
    title: string;
    isPaneActive: boolean;
    linkCount: number;
    onRename: (newTitle: string) => void;
    onOpenLinkModal: () => void;
    onShowInGraph: () => void;
}

export function PaneHeader({
                               folder,
                               title,
                               isPaneActive,
                               linkCount,
                               onRename,
                               onOpenLinkModal,
                               onShowInGraph,
                           }: PaneHeaderProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [value, setValue] = useState(title);
    const submittedRef = useRef(false);

    useEffect(() => {
        setValue(title);
    }, [title]);

    const handleCommit = () => {
        if (submittedRef.current) return;
        submittedRef.current = true;
        setIsEditing(false);

        const trimmed = value.trim();
        if (trimmed && trimmed !== title) {
            onRename(trimmed);
        } else {
            setValue(title);
        }
    };

    const handleCancel = () => {
        if (submittedRef.current) return;
        submittedRef.current = true;
        setIsEditing(false);
        setValue(title);
    };

    return (
        <div className="h-9 px-5 bg-[#121212] border-b border-[#222] flex items-center justify-between gap-2 text-xs shrink-0 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <Folder size={12} className="text-gray-600 shrink-0" />
                <span className="text-gray-500 truncate max-w-[260px] shrink-0" title={folder}>
                    {folder}
                </span>
                <span className="text-gray-600 shrink-0">/</span>

                {isEditing ? (
                    <input
                        autoFocus
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        onFocus={(e) => {
                            submittedRef.current = false;
                            e.currentTarget.select();
                        }}
                        onBlur={handleCommit}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                handleCommit();
                            } else if (e.key === 'Escape') {
                                e.preventDefault();
                                handleCancel();
                            }
                        }}
                        className="bg-[#1c1c1c] border border-[#3a3a3a] text-gray-100 text-xs px-1.5 py-0.5 rounded outline-none flex-1 min-w-0 max-w-sm"
                    />
                ) : (
                    <button
                        type="button"
                        onClick={() => {
                            submittedRef.current = false;
                            setIsEditing(true);
                        }}
                        title="Нажмите, чтобы переименовать заметку"
                        className={`truncate text-left hover:text-white transition-colors ${
                            isPaneActive ? 'text-gray-200 font-medium' : 'text-gray-400'
                        }`}
                    >
                        {title}
                    </button>
                )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
                <button
                    type="button"
                    onClick={onOpenLinkModal}
                    title="Связать эту заметку с другими заметками"
                    className="flex items-center gap-1.5 px-2 py-1 rounded text-gray-400 hover:text-blue-300 hover:bg-[#1e1e1e] transition-colors"
                >
                    <Link2 size={13} />
                    <span className="hidden sm:inline">Связать</span>
                    {linkCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-blue-500/20 text-blue-300 text-[10px] font-medium">
                            {linkCount}
                        </span>
                    )}
                </button>
                <button
                    type="button"
                    onClick={onShowInGraph}
                    title="Показать заметку на графе"
                    className="p-1 rounded text-gray-500 hover:text-purple-300 hover:bg-[#1e1e1e] transition-colors"
                >
                    <Network size={13} />
                </button>
            </div>
        </div>
    );
}