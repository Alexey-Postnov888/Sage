import type { DragEvent } from 'react';
import { Bot, Columns2, Link2, Plus, Rows2, X } from 'lucide-react';
import type { Note } from '../../types';
import { MAX_PANES, type PaneTab, type SplitDirection } from '../../utils/layoutTree';
import { PaneTabItem } from './PaneTabItem';

interface PaneTabBarProps {
    tabs: PaneTab[];
    activeTabId: string | null;
    isPaneActive: boolean;
    canClosePane: boolean;
    canSplitRow: boolean;
    canSplitColumn: boolean;
    isMaxPanes: boolean;
    isTopRightPane: boolean;
    isChatOpen: boolean;
    isLinksPanelOpen: boolean;
    isTabDropTarget: boolean;
    notes: Note[];
    isNoteDirty: (noteId: string | null) => boolean;
    onSelectTab: (tabId: string) => void;
    onCloseTab: (tabId: string) => void;
    onAddTab: () => void;
    onSplit: (direction: SplitDirection) => void;
    onClosePane: () => void;
    onToggleChat: () => void;
    onToggleLinksPanel: () => void;
    onTabBarDragOver: (e: DragEvent) => void;
    onTabBarDrop: (e: DragEvent) => void;
}

export function PaneTabBar({
                               tabs,
                               activeTabId,
                               isPaneActive,
                               canClosePane,
                               canSplitRow,
                               canSplitColumn,
                               isMaxPanes,
                               isTopRightPane,
                               isChatOpen,
                               isLinksPanelOpen,
                               isTabDropTarget,
                               notes,
                               isNoteDirty,
                               onSelectTab,
                               onCloseTab,
                               onAddTab,
                               onSplit,
                               onClosePane,
                               onToggleChat,
                               onToggleLinksPanel,
                               onTabBarDragOver,
                               onTabBarDrop,
                           }: PaneTabBarProps) {
    const rowSplitTitle = canSplitRow
        ? 'Разделить вправо'
        : isMaxPanes
            ? `Достигнут лимит панелей (${MAX_PANES})`
            : 'Панель слишком узкая для разделения';

    const columnSplitTitle = canSplitColumn
        ? 'Разделить вниз'
        : isMaxPanes
            ? `Достигнут лимит панелей (${MAX_PANES})`
            : 'Панель слишком низкая для разделения';

    return (
        <div
            onDragOver={onTabBarDragOver}
            onDrop={onTabBarDrop}
            className={`h-9 border-b flex items-center justify-between shrink-0 min-w-0 transition-colors ${
                isTabDropTarget
                    ? 'bg-blue-500/10 border-blue-500/50'
                    : 'bg-[#1a1a1a] border-[#2a2a2a]'
            }`}
        >
            <div className="flex items-center h-full min-w-0 flex-1 overflow-x-auto custom-scrollbar">
                {tabs.map((tab) => {
                    const note = tab.noteId ? notes.find((n) => n.id === tab.noteId) : null;
                    const title = note ? note.title : 'Новая вкладка';

                    return (
                        <PaneTabItem
                            key={tab.id}
                            title={title}
                            isActive={tab.id === activeTabId}
                            isPaneActive={isPaneActive}
                            isDirty={isNoteDirty(tab.noteId)}
                            onSelect={() => onSelectTab(tab.id)}
                            onClose={() => onCloseTab(tab.id)}
                        />
                    );
                })}

                {isTabDropTarget ? (
                    <div className="pointer-events-none flex items-center gap-1 h-7 my-auto mx-1.5 px-2.5 rounded border border-dashed border-blue-400/70 bg-blue-500/20 text-blue-200 text-xs shrink-0 animate-in">
                        <Plus size={12} />
                        <span>Новая вкладка</span>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={onAddTab}
                        title="Новая вкладка"
                        className="h-full px-2.5 text-gray-500 hover:text-gray-200 hover:bg-[#242424] transition-colors shrink-0"
                    >
                        <Plus size={14} />
                    </button>
                )}
            </div>

            <div className="flex items-center gap-0.5 px-2 shrink-0 border-l border-[#2a2a2a]/60">
                <button
                    type="button"
                    disabled={!canSplitRow}
                    onClick={() => onSplit('row')}
                    title={rowSplitTitle}
                    className="p-1.5 rounded text-gray-500 hover:text-gray-200 hover:bg-[#2a2a2a] transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-gray-500"
                >
                    <Columns2 size={14} />
                </button>
                <button
                    type="button"
                    disabled={!canSplitColumn}
                    onClick={() => onSplit('column')}
                    title={columnSplitTitle}
                    className="p-1.5 rounded text-gray-500 hover:text-gray-200 hover:bg-[#2a2a2a] transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-gray-500"
                >
                    <Rows2 size={14} />
                </button>

                {canClosePane && (
                    <button
                        type="button"
                        onClick={onClosePane}
                        title="Закрыть панель"
                        className="p-1.5 rounded text-gray-500 hover:text-red-400 hover:bg-[#2a2a2a] transition-colors"
                    >
                        <X size={14} />
                    </button>
                )}

                {isTopRightPane && (
                    <>
                        <div className="w-px h-4 bg-[#2a2a2a] mx-1" />
                        <button
                            type="button"
                            onClick={onToggleLinksPanel}
                            title={
                                isLinksPanelOpen
                                    ? 'Скрыть панель связей заметки'
                                    : 'Открыть панель связей заметки'
                            }
                            className={`p-1.5 rounded transition-colors ${
                                isLinksPanelOpen
                                    ? 'bg-blue-500/20 text-blue-300'
                                    : 'text-gray-500 hover:text-gray-200 hover:bg-[#2a2a2a]'
                            }`}
                        >
                            <Link2 size={15} />
                        </button>
                        <button
                            type="button"
                            onClick={onToggleChat}
                            title={isChatOpen ? 'Скрыть ассистента' : 'Открыть ассистента'}
                            className={`p-1.5 rounded transition-colors ${
                                isChatOpen
                                    ? 'bg-[#2a2a2a] text-gray-200'
                                    : 'text-gray-500 hover:text-gray-200 hover:bg-[#2a2a2a]'
                            }`}
                        >
                            <Bot size={15} />
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}