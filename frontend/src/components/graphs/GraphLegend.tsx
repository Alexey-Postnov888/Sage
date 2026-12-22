import { useState } from 'react';
import { ChevronDown, ChevronRight, Folder as FolderIcon, Layers, Minimize2, Maximize2, X } from 'lucide-react';
import type { Folder, Note } from '../../types';
import { getFolderColor } from '../../utils/graphLinks';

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

    const noteCountByFolder = new Map<string, number>();
    let rootNoteCount = 0;

    for (const note of notes) {
        if (!note.folderId) {
            rootNoteCount++;
        } else {
            noteCountByFolder.set(note.folderId, (noteCountByFolder.get(note.folderId) ?? 0) + 1);
        }
    }

    const sortedFolders = folders
        .slice()
        .sort((a, b) => a.title.localeCompare(b.title, 'ru'));

    if (sortedFolders.length === 0 && rootNoteCount === 0) {
        return null;
    }

    return (
        <div className="absolute top-3 left-3 z-20 w-56 max-h-[60%] flex flex-col bg-[#18181b]/92 border border-[#2c2c34] rounded-lg shadow-xl backdrop-blur-sm text-xs overflow-hidden">
            <div className="flex items-center justify-between px-2.5 py-2 border-b border-[#26262e]">
                <button
                    type="button"
                    onClick={() => setIsOpen((v) => !v)}
                    className="flex items-center gap-1.5 text-gray-300 hover:text-white font-medium transition-colors"
                >
                    {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    <Layers size={13} className="text-blue-400" />
                    <span>Папки ({sortedFolders.length})</span>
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
                        {sortedFolders.map((folder) => {
                            const color = getFolderColor(folder.id);
                            const count = noteCountByFolder.get(folder.id) ?? 0;
                            const isSelected = highlightedFolderId === folder.id;
                            const isCollapsed = collapsedFolderIds.has(folder.id);

                            return (
                                <div
                                    key={folder.id}
                                    className={`group flex items-center justify-between gap-1 px-2 py-1 rounded transition-colors ${
                                        isSelected
                                            ? 'bg-blue-500/20 text-white border border-blue-500/40'
                                            : 'text-gray-300 hover:bg-[#24242b] border border-transparent'
                                    }`}
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onSelectFolder(isSelected ? null : folder.id)
                                        }
                                        className="flex items-center gap-2 min-w-0 flex-1 text-left"
                                        title={`Подсветить заметки папки "${folder.title}"`}
                                    >
                                        <span
                                            className="w-2.5 h-2.5 rounded-full shrink-0"
                                            style={{ backgroundColor: color }}
                                        />
                                        <span className="truncate">{folder.title}</span>
                                    </button>

                                    <div className="flex items-center gap-1 shrink-0">
                                        <span className="text-[10px] text-gray-500 tabular-nums">
                                            {count}
                                        </span>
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
                            );
                        })}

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