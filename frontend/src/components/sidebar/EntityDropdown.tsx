import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react';

export interface EntityOption {
    id: string;
    title: string;
}

interface EntityDropdownProps {
    label: string;
    placeholder: string;
    createPlaceholder: string;
    icon: ReactNode;
    items: EntityOption[];
    activeId: string | null;
    disabled?: boolean;
    onSelect: (id: string) => void;
    onCreate: (title: string) => Promise<void> | void;
    onRename: (id: string, title: string) => Promise<void> | void;
    onRequestDelete: (item: EntityOption) => void;
}

export function EntityDropdown({
                                   label,
                                   placeholder,
                                   createPlaceholder,
                                   icon,
                                   items,
                                   activeId,
                                   disabled = false,
                                   onSelect,
                                   onCreate,
                                   onRename,
                                   onRequestDelete,
                               }: EntityDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [createValue, setCreateValue] = useState('');
    const [renamingId, setRenamingId] = useState<string | null>(null);
    const [renameValue, setRenameValue] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);

    const activeItem = items.find((item) => item.id === activeId) ?? null;

    useEffect(() => {
        if (!isOpen) return;

        const handleOutsideClick = (e: MouseEvent) => {
            if (!containerRef.current?.contains(e.target as Node)) {
                setIsOpen(false);
                setIsCreating(false);
                setRenamingId(null);
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsOpen(false);
                setIsCreating(false);
                setRenamingId(null);
            }
        };

        window.addEventListener('mousedown', handleOutsideClick);
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('mousedown', handleOutsideClick);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen]);

    const handleCommitCreate = async () => {
        const trimmed = createValue.trim();
        setIsCreating(false);
        setCreateValue('');
        if (!trimmed) return;

        await onCreate(trimmed);
        setIsOpen(false);
    };

    const handleCommitRename = async (item: EntityOption) => {
        const trimmed = renameValue.trim();
        setRenamingId(null);
        if (!trimmed || trimmed === item.title) return;

        await onRename(item.id, trimmed);
    };

    return (
        <div ref={containerRef} className="relative">
            <button
                type="button"
                disabled={disabled}
                onClick={() => setIsOpen((prev) => !prev)}
                title={label}
                className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-[#141414] hover:bg-[#222] border border-[#2a2a2a] text-xs text-gray-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
                <span className="flex items-center gap-1.5 min-w-0">
                    <span className="text-gray-500 shrink-0">{icon}</span>
                    <span className={`truncate ${activeItem ? 'text-gray-200' : 'text-gray-500'}`}>
                        {activeItem?.title ?? placeholder}
                    </span>
                </span>
                <ChevronDown
                    size={13}
                    className={`text-gray-500 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                    }`}
                />
            </button>

            {isOpen && (
                <div className="absolute left-0 right-0 top-full mt-1 z-40 rounded-md bg-[#1e1e1e] border border-[#303030] shadow-2xl overflow-hidden">
                    <div className="px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-gray-500 border-b border-[#2a2a2a]">
                        {label}
                    </div>

                    <div className="max-h-48 overflow-y-auto custom-scrollbar p-1 space-y-0.5">
                        {items.length === 0 && !isCreating && (
                            <div className="px-2 py-2 text-xs text-gray-500 text-center">
                                Список пуст
                            </div>
                        )}

                        {items.map((item) => {
                            const isSelected = item.id === activeId;
                            const isEditing = renamingId === item.id;

                            if (isEditing) {
                                return (
                                    <div key={item.id} className="px-1 py-0.5">
                                        <input
                                            autoFocus
                                            value={renameValue}
                                            onChange={(e) => setRenameValue(e.target.value)}
                                            onFocus={(e) => e.currentTarget.select()}
                                            onBlur={() => void handleCommitRename(item)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    void handleCommitRename(item);
                                                } else if (e.key === 'Escape') {
                                                    e.preventDefault();
                                                    setRenamingId(null);
                                                }
                                            }}
                                            className="w-full bg-[#121212] border border-gray-600 text-gray-200 text-xs px-1.5 py-1 rounded outline-none"
                                        />
                                    </div>
                                );
                            }

                            return (
                                <div
                                    key={item.id}
                                    onClick={() => {
                                        onSelect(item.id);
                                        setIsOpen(false);
                                    }}
                                    className={`group flex items-center justify-between gap-1.5 px-2 py-1.5 rounded text-xs cursor-pointer transition-colors ${
                                        isSelected
                                            ? 'bg-[#2a2a2a] text-gray-100'
                                            : 'text-gray-400 hover:bg-[#252525] hover:text-gray-200'
                                    }`}
                                >
                                    <span className="flex items-center gap-1.5 min-w-0">
                                        <Check
                                            size={12}
                                            className={`shrink-0 ${
                                                isSelected ? 'text-blue-400' : 'opacity-0'
                                            }`}
                                        />
                                        <span className="truncate">{item.title}</span>
                                    </span>

                                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                        <button
                                            type="button"
                                            title="Переименовать"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setRenamingId(item.id);
                                                setRenameValue(item.title);
                                            }}
                                            className="p-1 rounded hover:bg-[#333] text-gray-400 hover:text-gray-200"
                                        >
                                            <Pencil size={11} />
                                        </button>
                                        <button
                                            type="button"
                                            title="Удалить"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setIsOpen(false);
                                                onRequestDelete(item);
                                            }}
                                            className="p-1 rounded hover:bg-[#333] text-gray-400 hover:text-red-400"
                                        >
                                            <Trash2 size={11} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="border-t border-[#2a2a2a] p-1">
                        {isCreating ? (
                            <input
                                autoFocus
                                value={createValue}
                                placeholder={createPlaceholder}
                                onChange={(e) => setCreateValue(e.target.value)}
                                onBlur={() => void handleCommitCreate()}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        void handleCommitCreate();
                                    } else if (e.key === 'Escape') {
                                        e.preventDefault();
                                        setIsCreating(false);
                                        setCreateValue('');
                                    }
                                }}
                                className="w-full bg-[#121212] border border-blue-500/60 text-gray-200 text-xs px-2 py-1 rounded outline-none"
                            />
                        ) : (
                            <button
                                type="button"
                                onClick={() => setIsCreating(true)}
                                className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded text-xs text-blue-400 hover:bg-[#252525] transition-colors"
                            >
                                <Plus size={13} />
                                <span>Создать</span>
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}