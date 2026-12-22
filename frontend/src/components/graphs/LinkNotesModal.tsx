import { useEffect, useMemo, useState } from 'react';
import { Check, FileText, Folder, Link2, Loader2, Search, X } from 'lucide-react';
import type { Note } from '../../types';

interface LinkNotesModalProps {
    isOpen: boolean;
    sourceNote: Note | null;
    candidates: Note[];
    initialSelectedIds: string[];
    wikiLinkedIds?: string[];
    isSaving?: boolean;
    onClose: () => void;
    onSave: (targetNoteIds: string[]) => Promise<boolean> | boolean | void;
}

export function LinkNotesModal({
                                   isOpen,
                                   sourceNote,
                                   candidates,
                                   initialSelectedIds,
                                   wikiLinkedIds = [],
                                   isSaving = false,
                                   onClose,
                                   onSave,
                               }: LinkNotesModalProps) {
    const [query, setQuery] = useState('');
    const [onlySelected, setOnlySelected] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(
        () => new Set(initialSelectedIds)
    );

    const wikiLinkedSet = useMemo(() => new Set(wikiLinkedIds), [wikiLinkedIds]);

    useEffect(() => {
        if (!isOpen) return;
        setQuery('');
        setOnlySelected(false);
        setSelectedIds(new Set(initialSelectedIds));
    }, [isOpen, sourceNote?.id, initialSelectedIds]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isSaving) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, isSaving, onClose]);

    const filteredCandidates = useMemo(() => {
        const q = query.trim().toLowerCase();
        return candidates
            .filter((n) => n.id !== sourceNote?.id)
            .filter((n) => (onlySelected ? selectedIds.has(n.id) : true))
            .filter((n) =>
                !q
                    ? true
                    : n.title.toLowerCase().includes(q) ||
                    n.folder.toLowerCase().includes(q)
            )
            .sort((a, b) => {
                const aSelected = selectedIds.has(a.id) ? 0 : 1;
                const bSelected = selectedIds.has(b.id) ? 0 : 1;
                if (aSelected !== bSelected) return aSelected - bSelected;
                return a.title.localeCompare(b.title, 'ru');
            });
    }, [candidates, sourceNote?.id, query, onlySelected, selectedIds]);

    if (!isOpen || !sourceNote) return null;

    const toggleId = (id: string) => {
        if (isSaving) return;
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const handleSave = async () => {
        if (isSaving) return;
        const result = await onSave(Array.from(selectedIds));
        if (result !== false) {
            onClose();
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[1px]"
            onClick={() => {
                if (!isSaving) onClose();
            }}
        >
            <div
                className="w-full max-w-lg bg-[#1a1a1a] border border-[#2f2f2f] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a2a2a] bg-[#1e1e1e]">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded bg-blue-500/15 border border-blue-500/30 flex items-center justify-center shrink-0">
                            <Link2 size={15} className="text-blue-400" />
                        </div>
                        <div className="min-w-0">
                            <div className="text-sm font-medium text-gray-100">
                                Связать заметку
                            </div>
                            <div className="text-xs text-gray-400 truncate">
                                {sourceNote.title}
                            </div>
                        </div>
                    </div>
                    <button
                        type="button"
                        disabled={isSaving}
                        onClick={onClose}
                        className="text-gray-500 hover:text-gray-200 p-1 rounded transition-colors disabled:opacity-40"
                        title="Закрыть"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="p-3 border-b border-[#262626] space-y-2.5">
                    <div className="relative">
                        <Search
                            size={14}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                        />
                        <input
                            autoFocus
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Поиск заметки по названию или папке..."
                            className="w-full bg-[#121212] border border-[#2f2f2f] rounded pl-9 pr-3 py-1.5 text-sm text-gray-200 placeholder:text-gray-600 outline-none focus:border-blue-500/60"
                        />
                    </div>

                    <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => setOnlySelected(false)}
                                className={`px-2 py-1 rounded transition-colors ${
                                    !onlySelected
                                        ? 'bg-[#2a2a2a] text-gray-100'
                                        : 'text-gray-500 hover:text-gray-300'
                                }`}
                            >
                                Все ({Math.max(candidates.length - 1, 0)})
                            </button>
                            <button
                                type="button"
                                onClick={() => setOnlySelected(true)}
                                className={`px-2 py-1 rounded transition-colors ${
                                    onlySelected
                                        ? 'bg-blue-500/20 text-blue-300'
                                        : 'text-gray-500 hover:text-gray-300'
                                }`}
                            >
                                Выбранные ({selectedIds.size})
                            </button>
                        </div>

                        {selectedIds.size > 0 && (
                            <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => setSelectedIds(new Set())}
                                className="text-gray-500 hover:text-red-400 transition-colors disabled:opacity-40"
                            >
                                Снять все
                            </button>
                        )}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
                    {filteredCandidates.length === 0 ? (
                        <div className="py-10 text-center text-xs text-gray-500">
                            {candidates.length <= 1
                                ? 'В этом проекте пока нет других заметок для связывания.'
                                : 'Подходящих заметок не найдено.'}
                        </div>
                    ) : (
                        filteredCandidates.map((note) => {
                            const checked = selectedIds.has(note.id);
                            const hasWikiLink = wikiLinkedSet.has(note.id);
                            return (
                                <button
                                    key={note.id}
                                    type="button"
                                    disabled={isSaving}
                                    onClick={() => toggleId(note.id)}
                                    className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md text-left transition-colors ${
                                        checked
                                            ? 'bg-blue-500/15 border border-blue-500/40 text-gray-100'
                                            : 'hover:bg-[#232323] border border-transparent text-gray-300'
                                    }`}
                                >
                                    <div className="flex items-start gap-2.5 min-w-0">
                                        <FileText
                                            size={14}
                                            className={`mt-0.5 shrink-0 ${
                                                checked ? 'text-blue-400' : 'text-gray-500'
                                            }`}
                                        />
                                        <div className="min-w-0">
                                            <div className="text-sm truncate flex items-center gap-1.5">
                                                <span className="truncate">{note.title}</span>
                                                {hasWikiLink && (
                                                    <span
                                                        title="Уже упоминается в тексте через [[...]]"
                                                        className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 shrink-0"
                                                    >
                                                        [[link]]
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-[11px] text-gray-500 truncate flex items-center gap-1 mt-0.5">
                                                <Folder size={10} className="shrink-0" />
                                                <span className="truncate">{note.folder}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <span
                                        className={`w-5 h-5 rounded flex items-center justify-center shrink-0 border transition-colors ${
                                            checked
                                                ? 'bg-blue-500 border-blue-500 text-white'
                                                : 'border-[#3a3a3a] text-transparent'
                                        }`}
                                    >
                                        <Check size={13} />
                                    </span>
                                </button>
                            );
                        })
                    )}
                </div>

                <div className="flex items-center justify-between px-4 py-3 border-t border-[#2a2a2a] bg-[#161616]">
                    <span className="text-xs text-gray-400">
                        Выбрано связей: <strong className="text-gray-200">{selectedIds.size}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={isSaving}
                            onClick={onClose}
                            className="px-3 py-1.5 rounded text-xs text-gray-300 hover:bg-[#242424] transition-colors disabled:opacity-40"
                        >
                            Отмена
                        </button>
                        <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => void handleSave()}
                            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors disabled:opacity-60"
                        >
                            {isSaving && <Loader2 size={13} className="animate-spin" />}
                            <span>{isSaving ? 'Сохранение...' : 'Сохранить связи'}</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}