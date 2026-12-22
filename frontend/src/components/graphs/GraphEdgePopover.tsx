import { useEffect, useState } from 'react';
import { Check, ExternalLink, Link2, Loader2, Tag, Unlink, X } from 'lucide-react';
import type { GraphEdge } from '../../types/graph';

interface GraphEdgePopoverProps {
    edge: GraphEdge;
    sourceTitle: string;
    targetTitle: string;
    x: number;
    y: number;
    isSaving?: boolean;
    onClose: () => void;
    onDelete?: (edge: GraphEdge) => Promise<boolean> | boolean | void;
    onSaveLabel?: (edge: GraphEdge, label: string | null) => Promise<boolean> | boolean | void;
    onOpenSourceNote?: (noteId: string) => void;
}

export function GraphEdgePopover({
                                     edge,
                                     sourceTitle,
                                     targetTitle,
                                     x,
                                     y,
                                     isSaving = false,
                                     onClose,
                                     onDelete,
                                     onSaveLabel,
                                     onOpenSourceNote,
                                 }: GraphEdgePopoverProps) {
    const [labelValue, setLabelValue] = useState(edge.label ?? '');

    useEffect(() => {
        setLabelValue(edge.label ?? '');
    }, [edge.id, edge.label]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    const hasManualPart =
        edge.origin !== 'wikilink' && Boolean(edge.manualSourceNoteId && edge.manualTargetNoteId);

    const originLabel =
        edge.origin === 'wikilink'
            ? 'Авто-связь [[link]]'
            : edge.origin === 'both'
                ? 'Ручная + [[link]]'
                : 'Ручная связь';

    const handleSaveLabel = async () => {
        if (!onSaveLabel || isSaving) return;
        const ok = await onSaveLabel(edge, labelValue.trim() || null);
        if (ok !== false) {
            onClose();
        }
    };

    const handleDelete = async () => {
        if (!onDelete || isSaving) return;
        const ok = await onDelete(edge);
        if (ok !== false) {
            onClose();
        }
    };

    return (
        <div
            style={{ left: x, top: y }}
            onMouseDown={(e) => e.stopPropagation()}
            className="absolute z-30 w-72 bg-[#1c1c20]/98 border border-[#32323a] rounded-lg shadow-2xl p-3 text-xs space-y-2.5 backdrop-blur-sm"
        >
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-gray-400">
                        <Link2 size={12} className="text-blue-400 shrink-0" />
                        <span>{originLabel}</span>
                    </div>
                    <div className="text-gray-100 font-medium leading-snug break-words">
                        <span>{sourceTitle}</span>
                        <span className="text-gray-500 mx-1.5">
                            {edge.isBidirectional ? '↔' : '→'}
                        </span>
                        <span>{targetTitle}</span>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="p-0.5 rounded text-gray-500 hover:text-gray-200 transition-colors shrink-0"
                    title="Закрыть"
                >
                    <X size={14} />
                </button>
            </div>

            {hasManualPart ? (
                <>
                    {onSaveLabel && (
                        <div className="space-y-1.5">
                            <label className="flex items-center gap-1 text-[11px] text-gray-400">
                                <Tag size={11} />
                                <span>Подпись связи</span>
                            </label>
                            <div className="flex items-center gap-1.5">
                                <input
                                    autoFocus
                                    value={labelValue}
                                    disabled={isSaving}
                                    onChange={(e) => setLabelValue(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            void handleSaveLabel();
                                        }
                                    }}
                                    placeholder="например: зависит от, тезис..."
                                    className="flex-1 min-w-0 bg-[#121215] border border-[#2f2f36] rounded px-2 py-1 text-xs text-gray-200 placeholder:text-gray-600 outline-none focus:border-blue-500/60"
                                />
                                <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={() => void handleSaveLabel()}
                                    title="Сохранить подпись"
                                    className="p-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white transition-colors disabled:opacity-50"
                                >
                                    {isSaving ? (
                                        <Loader2 size={13} className="animate-spin" />
                                    ) : (
                                        <Check size={13} />
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                    {onDelete && (
                        <div className="pt-1 border-t border-[#2a2a32] flex justify-end">
                            <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => void handleDelete()}
                                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 transition-colors disabled:opacity-50"
                            >
                                <Unlink size={12} />
                                <span>Отвязать</span>
                            </button>
                        </div>
                    )}
                </>
            ) : (
                <div className="space-y-2 pt-1 border-t border-[#2a2a32]">
                    <p className="text-[11px] text-gray-400 leading-relaxed">
                        Эта связь создана автоматически через <code className="text-purple-300">[[ссылку]]</code> в тексте заметки. Чтобы убрать её, отредактируйте текст заметки.
                    </p>
                    {onOpenSourceNote && !edge.source.startsWith('folder:') && (
                        <button
                            type="button"
                            onClick={() => {
                                onOpenSourceNote(edge.source);
                                onClose();
                            }}
                            className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-[#25252b] hover:bg-[#2f2f37] text-gray-200 transition-colors"
                        >
                            <ExternalLink size={12} />
                            <span>Открыть исходную заметку</span>
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}