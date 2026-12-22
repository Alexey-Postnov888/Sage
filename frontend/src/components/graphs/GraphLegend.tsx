import { useMemo, useState } from 'react';
import {
    ChevronDown,
    ChevronRight,
    Folder as FolderIcon,
    Layers,
    Maximize2,
    Minimize2,
    X,
} from 'lucide-react';
import type { Folder, Note } from '../../types';
import { getFolderColor, getRootFolderId } from '../../utils/graphLinks';

type StringSet = Set<string>;

interface GraphLegendProps {
    folders: Folder[];
    notes: Note[];
    highlightedFolderId: string | null;
    collapsedFolderIds: StringSet;
    showFolderNodes: boolean;
    onSelectFolder: (folderId: string | null) => void;
    onToggleFolderCollapse: (folderId: string) => void;
}

export function GraphLegend({
                                folders,
                                notes,
                                highlightedFolderId,
                                collapsedFolderIds,
                                showFolderNodes,
                                onSelectFolder,
                                onToggleFolderCollapse,
                            }: GraphLegendProps) {
    const [isOpen, setIsOpen] = useState(true);
    const [expandedIds, setExpandedIds] = useState<StringSet>(() => new Set());

    const folderById = useMemo(
        () => new Map(folders.map((f) => [f.id, f])),
        [folders]
    );

    const childrenByParent = useMemo(() => {
        const map = new Map<string | null, Folder[]>();
        for (const folder of folders) {
            const key = folder.parentId && folderById.has(folder.parentId) ? folder.parentId : null;
            const list = map.get(key) ?? [];
            list.push(folder);
            map.set(key, list);
        }
        for (const list of map.values()) {
            list.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
        }
        return map;
    }, [folders, folderById]);

    const { noteCountByFolder, rootNoteCount } = useMemo(() => {
        const counts = new Map<string, number>();
        let rootCount = 0;

        for (const note of notes) {
            if (!note.folderId || !folderById.has(note.folderId)) {
                rootCount++;
            } else {
                counts.set(note.folderId, (counts.get(note.folderId) ?? 0) + 1);
            }
        }

        return { noteCountByFolder: counts, rootNoteCount: rootCount };
    }, [notes, folderById]);

    const rootFolders = childrenByParent.get(null) ?? [];

    if (folders.length === 0 && rootNoteCount === 0) {
        return null;
    }

    const toggleExpand = (folderId: string) => {
        setExpandedIds((prev) => {
            const next = new Set(prev);
            if (next.has(folderId)) next.delete(folderId);
            else next.add(folderId);
            return next;
        });
    };

    const renderFolderBranch = (folder: Folder, depth: number) => {
        const children = childrenByParent.get(folder.id) ?? [];
        const hasChildren = children.length > 0;
        const isExpanded = expandedIds.has(folder.id);
        const rootId = getRootFolderId(folder.id, folderById) ?? folder.id;
        const color = getFolderColor(rootId);
        const count = noteCountByFolder.get(folder.id) ?? 0;
        const isSelected = highlightedFolderId === folder.id;
        const isCollapsed = collapsedFolderIds.has(folder.id);

        return (
            <div key={folder.id} className="space-y-0.5">
                <div
                    style={{ paddingLeft: `${depth * 12 + 6}px` }}
                    className={`group flex items-center justify-between gap-1 pr-1.5 py-1 rounded transition-colors ${
                        isSelected
                            ? 'bg-blue-500/20 text-white border border-blue-500/40'
                            : 'text-gray-300 hover:bg-[#24242b] border border-transparent'
                    }`}
                >
                    <div className="flex items-center gap-1 min-w-0 flex-1">
                        {hasChildren ? (
                            <button
                                type="button"
                                onClick={() => toggleExpand(folder.id)}
                                className="p-0.5 rounded text-gray-500 hover:text-gray-200 shrink-0"
                                title={isExpanded ? 'Свернуть ветку' : 'Развернуть ветку'}
                            >
                                {isExpanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                            </button>
                        ) : (
                            <span className="w-3.5 shrink-0" />
                        )}

                        <button
                            type="button"
                            onClick={() => onSelectFolder(isSelected ? null : folder.id)}
                            className="flex items-center gap-1.5 min-w-0 flex-1 text-left"
                            title={`Подсветить папку "${folder.title}"`}
                        >
                            <span
                                className={`w-2.5 h-2.5 shrink-0 ${
                                    depth > 0
                                        ? 'rounded-full border border-dashed bg-transparent'
                                        : 'rounded-full'
                                }`}
                                style={
                                    depth > 0
                                        ? { borderColor: color }
                                        : { backgroundColor: color }
                                }
                            />
                            <span className="truncate">{folder.title}</span>
                        </button>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[10px] text-gray-500 tabular-nums">{count}</span>
                        {showFolderNodes && (
                            <button
                                type="button"
                                onClick={() => onToggleFolderCollapse(folder.id)}
                                title={
                                    isCollapsed
                                        ? 'Развернуть папку на графе'
                                        : 'Свернуть папку в один узел'
                                }
                                className="p-0.5 rounded text-gray-500 hover:text-gray-200 hover:bg-[#30303a] transition-colors"
                            >
                                {isCollapsed ? (
                                    <Maximize2 size={11} />
                                ) : (
                                    <Minimize2 size={11} />
                                )}
                            </button>
                        )}
                    </div>
                </div>

                {hasChildren && isExpanded && (
                    <div className="space-y-0.5">
                        {children.map((child) => renderFolderBranch(child, depth + 1))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="absolute top-3 left-3 z-20 w-60 max-h-[62%] flex flex-col bg-[#18181b]/92 border border-[#2c2c34] rounded-lg shadow-xl backdrop-blur-sm text-xs overflow-hidden">
            <div className="flex items-center justify-between px-2.5 py-2 border-b border-[#26262e]">
                <button
                    type="button"
                    onClick={() => setIsOpen((v) => !v)}
                    className="flex items-center gap-1.5 text-gray-300 hover:text-white font-medium transition-colors"
                >
                    {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    <Layers size={13} className="text-blue-400" />
                    <span>Папки ({folders.length})</span>
                </button>

                {highlightedFolderId && (
                    <button
                        type="button"
                        onClick={() => onSelectFolder(null)}
                        title="Снять выделение папки"
                        className="p-0.5 rounded text-gray-400 hover:text-gray-100 hover:bg-[#2a2a32] transition-colors"
                    >
                        <X size={12} />
                    </button>
                )}
            </div>

            {isOpen && (
                <>
                    <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 custom-scrollbar">
                        {rootFolders.map((folder) => renderFolderBranch(folder, 0))}

                        {rootNoteCount > 0 && (
                            <div className="flex items-center justify-between gap-2 px-2 py-1 text-gray-500">
                                <span className="flex items-center gap-2 min-w-0">
                                    <span className="w-2.5 h-2.5 rounded-full bg-[#94a3b8] shrink-0" />
                                    <FolderIcon size={11} className="shrink-0 opacity-60" />
                                    <span className="truncate">Корень проекта</span>
                                </span>
                                <span className="text-[10px] tabular-nums">{rootNoteCount}</span>
                            </div>
                        )}
                    </div>

                    <div className="px-2.5 py-2 border-t border-[#26262e] bg-[#141417]/80 space-y-1 text-[10px] text-gray-500">
                        <div className="flex items-center gap-2">
                            <span className="w-4 h-0.5 bg-blue-400/80 inline-block" />
                            <span>Ручная связь</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-4 border-t border-dashed border-purple-400 inline-block" />
                            <span>Авто-связь [[link]]</span>
                        </div>
                        {showFolderNodes && (
                            <div className="flex items-center gap-2">
                                <span className="w-4 border-t border-dotted border-gray-400 inline-block" />
                                <span>Принадлежность папке</span>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}