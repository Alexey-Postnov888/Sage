import { useMemo } from 'react';
import {
    ArrowDownLeft,
    ArrowUpRight,
    Link2,
    Loader2,
    Network,
    RefreshCw,
    Unlink,
    X,
} from 'lucide-react';
import type { NoteLinkDto } from '../../api/commands';
import type { Note } from '../../types';
import type { LinkOrigin } from '../../types/graph';
import { getNoteConnections } from '../../utils/graphLinks';

interface NoteLinksPanelProps {
    activeNote: Note | null;
    projectNotes: Note[];
    manualLinks: NoteLinkDto[];
    getNoteContent?: (noteId: string) => string;
    isLoading?: boolean;
    isSaving?: boolean;
    onOpenLinkModal: (noteId: string) => void;
    onRemoveManualLink: (sourceNoteId: string, targetNoteId: string) => void;
    onUnlinkAll?: (noteId: string) => void;
    onSelectNote: (noteId: string) => void;
    onRefresh?: () => void;
    onOpenInGraph?: (noteId: string) => void;
    onClose?: () => void;
}

function OriginBadge({ origin }: { origin: LinkOrigin }) {
    if (origin === 'manual') return null;

    if (origin === 'wikilink') {
        return (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 shrink-0">
                [[link]]
            </span>
        );
    }

    return (
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 shrink-0">
            ручная + [[ ]]
        </span>
    );
}

export function NoteLinksPanel({
                                   activeNote,
                                   projectNotes,
                                   manualLinks,
                                   getNoteContent,
                                   isLoading = false,
                                   isSaving = false,
                                   onOpenLinkModal,
                                   onRemoveManualLink,
                                   onUnlinkAll,
                                   onSelectNote,
                                   onRefresh,
                                   onOpenInGraph,
                                   onClose,
                               }: NoteLinksPanelProps) {
    const noteMap = useMemo(
        () => new Map(projectNotes.map((n) => [n.id, n])),
        [projectNotes]
    );

    const connections = useMemo(
        () =>
            getNoteConnections(
                activeNote?.id ?? null,
                projectNotes,
                manualLinks,
                getNoteContent
            ),
        [activeNote?.id, projectNotes, manualLinks, getNoteContent]
    );

    const hasManualLinks = useMemo(() => {
        if (!activeNote) return false;
        return manualLinks.some(
            (l) => l.sourceNoteId === activeNote.id || l.targetNoteId === activeNote.id
        );
    }, [activeNote, manualLinks]);

    return (
        <aside className="w-76 shrink-0 border-l border-[#262626] bg-[#161616] flex flex-col h-full select-none">
            <div className="px-3 py-2.5 border-b border-[#262626] flex items-center justify-between bg-[#1b1b1b]">
                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-200">
                    <Link2 size={14} className="text-blue-400" />
                    <span>Связи заметки</span>
                    {(isLoading || isSaving) && (
                        <Loader2 size={12} className="animate-spin text-gray-500" />
                    )}
                </div>
                <div className="flex items-center gap-1">
                    {onRefresh && (
                        <button
                            type="button"
                            disabled={isLoading}
                            onClick={onRefresh}
                            title="Обновить связи"
                            className="p-1 rounded text-gray-500 hover:text-gray-200 hover:bg-[#262626] transition-colors disabled:opacity-40"
                        >
                            <RefreshCw size={13} />
                        </button>
                    )}
                    {onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            title="Закрыть панель связей"
                            className="p-1 rounded text-gray-500 hover:text-gray-200 hover:bg-[#262626] transition-colors"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>
            </div>

            {!activeNote ? (
                <div className="p-4 text-xs text-gray-500 leading-relaxed">
                    Выберите заметку на графе или в списке слева, чтобы просмотреть, связать или
                    отвязать её связи.
                </div>
            ) : (
                <>
                    <div className="p-3 border-b border-[#262626] space-y-2.5">
                        <div className="min-w-0">
                            <div
                                className="text-sm font-medium text-gray-100 truncate"
                                title={activeNote.title}
                            >
                                {activeNote.title}
                            </div>
                            <div className="text-[11px] text-gray-500 truncate mt-0.5">
                                {activeNote.folder}
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => onOpenLinkModal(activeNote.id)}
                                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-blue-600/90 hover:bg-blue-500 text-white text-xs font-medium transition-colors disabled:opacity-50"
                            >
                                <Link2 size={14} />
                                <span>Связать с заметками…</span>
                            </button>

                            {onUnlinkAll && hasManualLinks && (
                                <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={() => onUnlinkAll(activeNote.id)}
                                    className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-md bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-300 text-xs transition-colors disabled:opacity-50"
                                >
                                    <Unlink size={13} />
                                    <span>Отвязать все ручные связи</span>
                                </button>
                            )}

                            {onOpenInGraph && (
                                <button
                                    type="button"
                                    onClick={() => onOpenInGraph(activeNote.id)}
                                    className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-md bg-[#222222] hover:bg-[#2a2a2a] border border-[#2f2f2f] text-gray-300 text-xs transition-colors"
                                >
                                    <Network size={13} className="text-purple-400" />
                                    <span>Показать в графе</span>
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-3 space-y-5 text-xs custom-scrollbar">
                        <section className="space-y-1.5">
                            <div className="flex items-center justify-between text-gray-400 font-medium">
                                <span className="flex items-center gap-1.5">
                                    <ArrowUpRight size={13} className="text-blue-400" />
                                    Исходящие
                                </span>
                                <span className="text-[11px] text-gray-500">
                                    {connections.outgoing.length}
                                </span>
                            </div>

                            {connections.outgoing.length === 0 ? (
                                <div className="text-gray-600 py-1">
                                    Пока нет исходящих связей
                                </div>
                            ) : (
                                <div className="space-y-1">
                                    {connections.outgoing.map((entry) => {
                                        const target = noteMap.get(entry.noteId);
                                        if (!target) return null;
                                        const canDeleteManual = entry.origin !== 'wikilink';

                                        return (
                                            <div
                                                key={`out-${entry.noteId}`}
                                                className="flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-[#1d1d1d] hover:bg-[#252525] transition-colors"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => onSelectNote(target.id)}
                                                    className="min-w-0 flex-1 text-left space-y-0.5"
                                                    title={target.title}
                                                >
                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                        <span className="truncate text-gray-200">
                                                            {target.title}
                                                        </span>
                                                        <OriginBadge origin={entry.origin} />
                                                    </div>
                                                    {entry.label && (
                                                        <div className="text-[10px] text-blue-300/80 truncate">
                                                            #{entry.label}
                                                        </div>
                                                    )}
                                                </button>

                                                {canDeleteManual && (
                                                    <button
                                                        type="button"
                                                        disabled={isSaving}
                                                        onClick={() =>
                                                            onRemoveManualLink(
                                                                activeNote.id,
                                                                target.id
                                                            )
                                                        }
                                                        title="Отвязать заметку"
                                                        className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] text-gray-400 hover:text-red-300 hover:bg-red-500/15 transition-colors shrink-0 disabled:opacity-30"
                                                    >
                                                        <Unlink size={11} />
                                                        <span>Отвязать</span>
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>

                        <section className="space-y-1.5">
                            <div className="flex items-center justify-between text-gray-400 font-medium">
                                <span className="flex items-center gap-1.5">
                                    <ArrowDownLeft size={13} className="text-emerald-400" />
                                    Входящие (Backlinks)
                                </span>
                                <span className="text-[11px] text-gray-500">
                                    {connections.incoming.length}
                                </span>
                            </div>

                            {connections.incoming.length === 0 ? (
                                <div className="text-gray-600 py-1">
                                    Другие заметки пока не ссылаются сюда
                                </div>
                            ) : (
                                <div className="space-y-1">
                                    {connections.incoming.map((entry) => {
                                        const source = noteMap.get(entry.noteId);
                                        if (!source) return null;
                                        const canDeleteManual = entry.origin !== 'wikilink';

                                        return (
                                            <div
                                                key={`in-${entry.noteId}`}
                                                className="flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-[#1d1d1d] hover:bg-[#252525] transition-colors"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => onSelectNote(source.id)}
                                                    className="min-w-0 flex-1 text-left space-y-0.5"
                                                    title={source.title}
                                                >
                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                        <span className="truncate text-gray-300">
                                                            {source.title}
                                                        </span>
                                                        <OriginBadge origin={entry.origin} />
                                                    </div>
                                                    {entry.label && (
                                                        <div className="text-[10px] text-emerald-300/80 truncate">
                                                            #{entry.label}
                                                        </div>
                                                    )}
                                                </button>

                                                {canDeleteManual && (
                                                    <button
                                                        type="button"
                                                        disabled={isSaving}
                                                        onClick={() =>
                                                            onRemoveManualLink(
                                                                source.id,
                                                                activeNote.id
                                                            )
                                                        }
                                                        title="Отвязать входящую связь"
                                                        className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] text-gray-400 hover:text-red-300 hover:bg-red-500/15 transition-colors shrink-0 disabled:opacity-30"
                                                    >
                                                        <Unlink size={11} />
                                                        <span>Отвязать</span>
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    </div>
                </>
            )}
        </aside>
    );
}