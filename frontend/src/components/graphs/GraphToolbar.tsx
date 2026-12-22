import { useEffect, useRef, useState } from 'react';
import {
    ArrowLeft,
    ChevronRight,
    Crosshair,
    ExternalLink,
    Folder as FolderIcon,
    Maximize2,
    PanelRight,
    RotateCcw,
    Search,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import { DEFAULT_GRAPH_SETTINGS, type GraphSettings } from '../../types/graph';

interface GraphToolbarProps {
    workspaceTitle?: string;
    projectTitle: string;
    highlightedFolderTitle?: string | null;
    activeNoteTitle: string | null;
    canShowWorkspaceScope?: boolean;
    searchQuery: string;
    onSearchChange: (value: string) => void;
    settings: GraphSettings;
    onSettingsChange: (next: GraphSettings) => void;
    isLinksPanelOpen: boolean;
    onToggleLinksPanel: () => void;
    onClearHighlightedFolder?: () => void;
    onFitView: () => void;
    onFocusActiveNode: () => void;
    onOpenActiveNote: () => void;
    onBackToEditor: () => void;
    stats: { nodes: number; edges: number; manualLinks: number };
}

export function GraphToolbar({
                                 workspaceTitle,
                                 projectTitle,
                                 highlightedFolderTitle = null,
                                 activeNoteTitle,
                                 canShowWorkspaceScope = false,
                                 searchQuery,
                                 onSearchChange,
                                 settings,
                                 onSettingsChange,
                                 isLinksPanelOpen,
                                 onToggleLinksPanel,
                                 onClearHighlightedFolder,
                                 onFitView,
                                 onFocusActiveNode,
                                 onOpenActiveNote,
                                 onBackToEditor,
                                 stats,
                             }: GraphToolbarProps) {
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const settingsRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isSettingsOpen) return;
        const handleClickOutside = (e: MouseEvent) => {
            if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
                setIsSettingsOpen(false);
            }
        };
        window.addEventListener('mousedown', handleClickOutside);
        return () => window.removeEventListener('mousedown', handleClickOutside);
    }, [isSettingsOpen]);

    const toggleSetting = (key: keyof GraphSettings, value: boolean) => {
        onSettingsChange({ ...settings, [key]: value });
    };

    return (
        <div className="relative flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#181818] border-b border-[#262626] text-xs shrink-0 z-20">
            {/* Левая группа: возврат + хлебные крошки + масштаб + поиск */}
            <div className="flex items-center gap-2 flex-wrap min-w-0">
                <button
                    type="button"
                    onClick={onBackToEditor}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#222222] hover:bg-[#2b2b2b] border border-[#303030] text-gray-200 transition-colors"
                    title="Вернуться к редактору заметок"
                >
                    <ArrowLeft size={13} />
                    <span>Редактор</span>
                </button>

                {/* Хлебные крошки Воркспейс › Проект › Папка */}
                <div className="hidden lg:flex items-center gap-1 text-gray-400 px-1 min-w-0 max-w-[340px]">
                    {workspaceTitle && (
                        <>
                            <span
                                className="truncate max-w-[110px] text-gray-500"
                                title={`Воркспейс: ${workspaceTitle}`}
                            >
                                {workspaceTitle}
                            </span>
                            <ChevronRight size={12} className="text-gray-600 shrink-0" />
                        </>
                    )}
                    <span
                        className="truncate max-w-[120px] font-medium text-gray-300"
                        title={`Проект: ${projectTitle}`}
                    >
                        {settings.scope === 'workspace' ? 'Все проекты' : projectTitle}
                    </span>

                    {highlightedFolderTitle && (
                        <>
                            <ChevronRight size={12} className="text-gray-600 shrink-0" />
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-500/15 border border-blue-500/35 text-blue-300 max-w-[130px]">
                                <FolderIcon size={11} className="shrink-0" />
                                <span className="truncate">{highlightedFolderTitle}</span>
                                {onClearHighlightedFolder && (
                                    <button
                                        type="button"
                                        onClick={onClearHighlightedFolder}
                                        title="Снять выделение папки"
                                        className="hover:text-white transition-colors shrink-0"
                                    >
                                        <X size={11} />
                                    </button>
                                )}
                            </span>
                        </>
                    )}
                </div>

                {/* Масштаб: Воркспейс / Проект / Локальный */}
                <div className="flex items-center bg-[#121212] border border-[#2c2c2c] rounded p-0.5">
                    {canShowWorkspaceScope && (
                        <button
                            type="button"
                            onClick={() => onSettingsChange({ ...settings, scope: 'workspace' })}
                            title="Показать все заметки и папки текущего воркспейса"
                            className={`px-2 py-1 rounded transition-colors ${
                                settings.scope === 'workspace'
                                    ? 'bg-purple-500/20 text-purple-300'
                                    : 'text-gray-500 hover:text-gray-300'
                            }`}
                        >
                            Воркспейс
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => onSettingsChange({ ...settings, scope: 'global' })}
                        title="Показать граф текущего проекта"
                        className={`px-2 py-1 rounded transition-colors ${
                            settings.scope === 'global'
                                ? 'bg-[#2a2a2a] text-gray-100'
                                : 'text-gray-500 hover:text-gray-300'
                        }`}
                    >
                        Проект
                    </button>
                    <button
                        type="button"
                        disabled={!activeNoteTitle}
                        onClick={() => onSettingsChange({ ...settings, scope: 'local' })}
                        title={
                            activeNoteTitle
                                ? 'Показать связи вокруг выбранной заметки'
                                : 'Сначала выберите заметку'
                        }
                        className={`px-2 py-1 rounded transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${
                            settings.scope === 'local'
                                ? 'bg-blue-500/20 text-blue-300'
                                : 'text-gray-500 hover:text-gray-300'
                        }`}
                    >
                        Локальный
                    </button>
                </div>

                {settings.scope === 'local' && (
                    <div className="flex items-center gap-1 bg-[#121212] border border-[#2c2c2c] rounded px-2 py-1 text-gray-400">
                        <span>Глубина:</span>
                        {[1, 2, 3].map((depth) => (
                            <button
                                key={depth}
                                type="button"
                                onClick={() =>
                                    onSettingsChange({ ...settings, localDepth: depth })
                                }
                                className={`w-5 h-5 rounded text-[11px] transition-colors ${
                                    settings.localDepth === depth
                                        ? 'bg-blue-500/25 text-blue-300 font-medium'
                                        : 'text-gray-500 hover:text-gray-200'
                                }`}
                            >
                                {depth}
                            </button>
                        ))}
                    </div>
                )}

                {/* Поиск */}
                <div className="relative w-40 sm:w-52">
                    <Search
                        size={13}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500"
                    />
                    <input
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Поиск по графу..."
                        className="w-full bg-[#121212] border border-[#2c2c2c] rounded pl-8 pr-7 py-1.5 text-gray-200 placeholder:text-gray-600 outline-none focus:border-blue-500/60"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => onSearchChange('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-200"
                        >
                            <X size={12} />
                        </button>
                    )}
                </div>

                <span className="text-gray-500 hidden xl:inline">
                    Узлов: {stats.nodes} · Связей: {stats.edges}
                </span>
            </div>

            {/* Правая группа: действия, настройки, панель связей */}
            <div className="flex items-center gap-1.5">
                {activeNoteTitle && (
                    <button
                        type="button"
                        onClick={onOpenActiveNote}
                        title={`Открыть "${activeNoteTitle}" в редакторе`}
                        className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/35 text-blue-300 transition-colors max-w-[170px]"
                    >
                        <ExternalLink size={12} className="shrink-0" />
                        <span className="truncate">{activeNoteTitle}</span>
                    </button>
                )}

                <button
                    type="button"
                    disabled={!activeNoteTitle}
                    onClick={onFocusActiveNode}
                    title="Сфокусироваться на выбранной заметке"
                    className="p-1.5 rounded bg-[#1f1f1f] border border-[#2e2e2e] text-gray-300 hover:bg-[#282828] transition-colors disabled:opacity-35 disabled:cursor-not-allowed"
                >
                    <Crosshair size={14} />
                </button>

                <button
                    type="button"
                    onClick={onFitView}
                    title="Вместить весь граф в экран"
                    className="p-1.5 rounded bg-[#1f1f1f] border border-[#2e2e2e] text-gray-300 hover:bg-[#282828] transition-colors"
                >
                    <Maximize2 size={14} />
                </button>

                {/* Выпадающая панель настроек */}
                <div ref={settingsRef} className="relative">
                    <button
                        type="button"
                        onClick={() => setIsSettingsOpen((v) => !v)}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded border transition-colors ${
                            isSettingsOpen
                                ? 'bg-blue-500/15 border-blue-500/40 text-blue-300'
                                : 'bg-[#1f1f1f] border-[#2e2e2e] text-gray-300 hover:bg-[#282828]'
                        }`}
                    >
                        <SlidersHorizontal size={13} />
                        <span className="hidden sm:inline">Настройки</span>
                    </button>

                    {isSettingsOpen && (
                        <div className="absolute right-0 top-full mt-1.5 z-30 w-72 bg-[#1c1c1e] border border-[#303036] rounded-lg shadow-2xl p-3.5 space-y-3.5 max-h-[80vh] overflow-y-auto custom-scrollbar">
                            <div className="space-y-2">
                                <div className="text-[11px] uppercase tracking-wider text-gray-500">
                                    Фильтры
                                </div>
                                <label className="flex items-center justify-between text-gray-300 cursor-pointer">
                                    <span>Одиночные заметки</span>
                                    <input
                                        type="checkbox"
                                        checked={settings.showOrphans}
                                        onChange={(e) =>
                                            toggleSetting('showOrphans', e.target.checked)
                                        }
                                    />
                                </label>
                                <label className="flex items-center justify-between text-gray-300 cursor-pointer">
                                    <span>Ручные связи (GraphService)</span>
                                    <input
                                        type="checkbox"
                                        checked={settings.showManualLinks}
                                        onChange={(e) =>
                                            toggleSetting('showManualLinks', e.target.checked)
                                        }
                                    />
                                </label>
                                <label className="flex items-center justify-between text-gray-300 cursor-pointer">
                                    <span>Авто-связи [[wiki-links]]</span>
                                    <input
                                        type="checkbox"
                                        checked={settings.showWikiLinks}
                                        onChange={(e) =>
                                            toggleSetting('showWikiLinks', e.target.checked)
                                        }
                                    />
                                </label>
                            </div>

                            <div className="border-t border-[#2a2a30] pt-3 space-y-2">
                                <div className="text-[11px] uppercase tracking-wider text-gray-500">
                                    Структура и отображение
                                </div>
                                <label className="flex items-center justify-between text-gray-300 cursor-pointer">
                                    <span>Узлы-папки</span>
                                    <input
                                        type="checkbox"
                                        checked={settings.showFolderNodes}
                                        onChange={(e) =>
                                            toggleSetting('showFolderNodes', e.target.checked)
                                        }
                                    />
                                </label>
                                <label className="flex items-center justify-between text-gray-300 cursor-pointer">
                                    <span>Облака-кластеры папок</span>
                                    <input
                                        type="checkbox"
                                        checked={settings.showFolderClusters}
                                        onChange={(e) =>
                                            toggleSetting('showFolderClusters', e.target.checked)
                                        }
                                    />
                                </label>
                                <label className="flex items-center justify-between text-gray-300 cursor-pointer">
                                    <span>Цвета по папкам</span>
                                    <input
                                        type="checkbox"
                                        checked={settings.colorByFolder}
                                        onChange={(e) =>
                                            toggleSetting('colorByFolder', e.target.checked)
                                        }
                                    />
                                </label>
                                <label className="flex items-center justify-between text-gray-300 cursor-pointer">
                                    <span>Стрелки направления</span>
                                    <input
                                        type="checkbox"
                                        checked={settings.showArrows}
                                        onChange={(e) =>
                                            toggleSetting('showArrows', e.target.checked)
                                        }
                                    />
                                </label>
                                <label className="flex items-center justify-between text-gray-300 cursor-pointer">
                                    <span>Подписи узлов</span>
                                    <input
                                        type="checkbox"
                                        checked={settings.showLabels}
                                        onChange={(e) =>
                                            toggleSetting('showLabels', e.target.checked)
                                        }
                                    />
                                </label>
                                <label className="flex items-center justify-between text-gray-300 cursor-pointer">
                                    <span>Подписи связей</span>
                                    <input
                                        type="checkbox"
                                        checked={settings.showEdgeLabels}
                                        onChange={(e) =>
                                            toggleSetting('showEdgeLabels', e.target.checked)
                                        }
                                    />
                                </label>
                            </div>

                            <div className="border-t border-[#2a2a30] pt-3 space-y-2.5">
                                <div className="text-[11px] uppercase tracking-wider text-gray-500">
                                    Физика
                                </div>
                                <div className="space-y-1">
                                    <div className="flex justify-between text-gray-400">
                                        <span>Отталкивание</span>
                                        <span>{settings.repulsion}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={800}
                                        max={6500}
                                        step={200}
                                        value={settings.repulsion}
                                        onChange={(e) =>
                                            onSettingsChange({
                                                ...settings,
                                                repulsion: Number(e.target.value),
                                            })
                                        }
                                        className="w-full accent-blue-500"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <div className="flex justify-between text-gray-400">
                                        <span>Длина связей</span>
                                        <span>{settings.linkDistance}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={60}
                                        max={260}
                                        step={10}
                                        value={settings.linkDistance}
                                        onChange={(e) =>
                                            onSettingsChange({
                                                ...settings,
                                                linkDistance: Number(e.target.value),
                                            })
                                        }
                                        className="w-full accent-blue-500"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <div className="flex justify-between text-gray-400">
                                        <span>Притяжение к центру</span>
                                        <span>{Math.round(settings.centerForce * 1000)}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={0.004}
                                        max={0.04}
                                        step={0.002}
                                        value={settings.centerForce}
                                        onChange={(e) =>
                                            onSettingsChange({
                                                ...settings,
                                                centerForce: Number(e.target.value),
                                            })
                                        }
                                        className="w-full accent-blue-500"
                                    />
                                </div>
                            </div>

                            <div className="border-t border-[#2a2a30] pt-2.5 flex justify-end">
                                <button
                                    type="button"
                                    onClick={() =>
                                        onSettingsChange({
                                            ...DEFAULT_GRAPH_SETTINGS,
                                            scope: settings.scope,
                                        })
                                    }
                                    className="flex items-center gap-1.5 text-gray-400 hover:text-gray-200 transition-colors"
                                >
                                    <RotateCcw size={12} />
                                    <span>Сбросить настройки</span>
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <button
                    type="button"
                    onClick={onToggleLinksPanel}
                    title={
                        isLinksPanelOpen
                            ? 'Скрыть панель связей'
                            : 'Показать панель связей заметки'
                    }
                    className={`p-1.5 rounded border transition-colors ${
                        isLinksPanelOpen
                            ? 'bg-blue-500/15 border-blue-500/40 text-blue-300'
                            : 'bg-[#1f1f1f] border-[#2e2e2e] text-gray-400 hover:text-gray-200 hover:bg-[#282828]'
                    }`}
                >
                    <PanelRight size={14} />
                </button>
            </div>
        </div>
    );
}