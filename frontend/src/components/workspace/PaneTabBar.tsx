import { Bot, Columns2, Plus, Rows2, X } from 'lucide-react';
import type { Note } from '../../types';
import type { PaneTab, SplitDirection } from '../../utils/layoutTree';
import { PaneTabItem } from './PaneTabItem';

interface PaneTabBarProps {
    tabs: PaneTab[];
    activeTabId: string | null;
    isPaneActive: boolean;
    canClosePane: boolean;
    isTopRightPane: boolean;
    isChatOpen: boolean;
    notes: Note[];
    isNoteDirty: (noteId: string | null) => boolean;
    onSelectTab: (tabId: string) => void;
    onCloseTab: (tabId: string) => void;
    onAddTab: () => void;
    onSplit: (direction: SplitDirection) => void;
    onClosePane: () => void;
    onToggleChat: () => void;
}

export function PaneTabBar({
                               tabs,
                               activeTabId,
                               isPaneActive,
                               canClosePane,
                               isTopRightPane,
                               isChatOpen,
                               notes,
                               isNoteDirty,
                               onSelectTab,
                               onCloseTab,
                               onAddTab,
                               onSplit,
                               onClosePane,
                               onToggleChat,
                           }: PaneTabBarProps) {
    return (
        <div className="h-9 bg-[#1a1a1a] border-b border-[#2a2a2a] flex items-center justify-between shrink-0 min-w-0">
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

                <button
                    type="button"
                    onClick={onAddTab}
                    title="Новая вкладка"
                    className="h-full px-2.5 text-gray-500 hover:text-gray-200 hover:bg-[#242424] transition-colors shrink-0"
                >
                    <Plus size={14} />
                </button>
            </div>

            <div className="flex items-center gap-0.5 px-2 shrink-0 border-l border-[#2a2a2a]/60">
                <button
                    type="button"
                    onClick={() => onSplit('row')}
                    title="Разделить вправо"
                    className="p-1.5 rounded text-gray-500 hover:text-gray-200 hover:bg-[#2a2a2a] transition-colors"
                >
                    <Columns2 size={14} />
                </button>
                <button
                    type="button"
                    onClick={() => onSplit('column')}
                    title="Разделить вниз"
                    className="p-1.5 rounded text-gray-500 hover:text-gray-200 hover:bg-[#2a2a2a] transition-colors"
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