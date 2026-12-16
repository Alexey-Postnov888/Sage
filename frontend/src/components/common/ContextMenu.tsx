export interface MenuItem {
    label: string;
    shortcut?: string;
    onClick: () => void;
    danger?: boolean;
}

interface ContextMenuProps {
    x: number;
    y: number;
    items: MenuItem[];
    onClose: () => void;
}

export function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
    return (
        <div
            className="fixed bg-[#1e1e1e] border border-[#333] rounded-md shadow-2xl py-1.5 w-56 z-50 text-sm animate-in"
            style={{ top: y, left: x }}
            onClick={(e) => e.stopPropagation()}
        >
            {items.map((item, idx) => (
                <div key={idx}>
                    {item.label === '---' ? (
                        <div className="h-px bg-[#333] my-1"></div>
                    ) : (
                        <button
                            onClick={() => {
                                item.onClick();
                                onClose();
                            }}
                            className={`w-full flex items-center justify-between gap-3 text-left px-3 py-2 hover:bg-[#2a2a2a] transition-colors
                ${item.danger ? 'text-red-400 hover:text-red-300' : 'text-gray-300'}`}
                        >
                            <span>{item.label}</span>
                            {item.shortcut && (
                                <span className="text-[11px] text-gray-500 font-mono shrink-0">
                                    {item.shortcut}
                                </span>
                            )}
                        </button>
                    )}
                </div>
            ))}
        </div>
    );
}