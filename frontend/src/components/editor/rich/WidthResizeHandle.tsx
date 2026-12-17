import type { ResizeSide } from '../../../hooks/useEditorWidth';

interface WidthResizeHandleProps {
    side: ResizeSide;
    isResizing: boolean;
    onMouseDown: (e: React.MouseEvent) => void;
    onDoubleClick: () => void;
}

export function WidthResizeHandle({
                                      side,
                                      isResizing,
                                      onMouseDown,
                                      onDoubleClick,
                                  }: WidthResizeHandleProps) {
    const positionClass = side === 'left' ? '-left-4' : '-right-4';

    return (
        <div
            onMouseDown={onMouseDown}
            onClick={(e) => e.stopPropagation()}
            onDoubleClick={(e) => {
                e.stopPropagation();
                onDoubleClick();
            }}
            title="Потяните, чтобы изменить ширину (двойной клик — сбросить)"
            className={`group absolute top-0 bottom-0 ${positionClass} w-4 cursor-col-resize flex justify-center select-none z-10`}
        >
            <div
                className={`w-0.5 h-full rounded-full transition-colors ${
                    isResizing
                        ? 'bg-blue-500/70'
                        : 'bg-transparent group-hover:bg-[#3a3a3a]'
                }`}
            />
        </div>
    );
}