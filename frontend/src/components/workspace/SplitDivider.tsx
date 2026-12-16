import { useEffect, useState, type RefObject } from 'react';
import type { SplitDirection } from '../../utils/layoutTree';

interface SplitDividerProps {
    direction: SplitDirection;
    containerRef: RefObject<HTMLDivElement | null>;
    onResize: (ratio: number) => void;
    onReset: () => void;
}

export function SplitDivider({ direction, containerRef, onResize, onReset }: SplitDividerProps) {
    const [isDragging, setIsDragging] = useState(false);

    useEffect(() => {
        if (!isDragging) return;

        const prevCursor = document.body.style.cursor;
        const prevUserSelect = document.body.style.userSelect;
        document.body.style.cursor = direction === 'row' ? 'col-resize' : 'row-resize';
        document.body.style.userSelect = 'none';

        const handleMouseMove = (e: MouseEvent) => {
            const rect = containerRef.current?.getBoundingClientRect();
            if (!rect) return;

            const ratio =
                direction === 'row'
                    ? (e.clientX - rect.left) / rect.width
                    : (e.clientY - rect.top) / rect.height;

            onResize(ratio);
        };

        const handleMouseUp = () => {
            setIsDragging(false);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);

        return () => {
            document.body.style.cursor = prevCursor;
            document.body.style.userSelect = prevUserSelect;
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, direction, containerRef, onResize]);

    const isRow = direction === 'row';

    return (
        <div
            onMouseDown={(e) => {
                e.preventDefault();
                setIsDragging(true);
            }}
            onDoubleClick={onReset}
            title="Потяните, чтобы изменить размер (двойной клик — 50/50)"
            className={`group relative shrink-0 z-10 flex items-center justify-center ${
                isRow
                    ? 'w-[1px] cursor-col-resize bg-[#2a2a2a]'
                    : 'h-[1px] cursor-row-resize bg-[#2a2a2a]'
            }`}
        >
            <div
                className={`absolute transition-colors ${
                    isRow ? 'inset-y-0 -left-1.5 -right-1.5' : 'inset-x-0 -top-1.5 -bottom-1.5'
                }`}
            />
            <div
                className={`pointer-events-none transition-colors ${
                    isRow ? 'w-[3px] h-full' : 'h-[3px] w-full'
                } ${isDragging ? 'bg-blue-500/80' : 'bg-transparent group-hover:bg-blue-500/50'}`}
            />
        </div>
    );
}