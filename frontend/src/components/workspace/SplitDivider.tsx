import { useEffect, useState, type RefObject } from 'react';
import type { SplitDirection } from '../../utils/layoutTree';

interface SplitDividerProps {
    direction: SplitDirection;
    containerRef: RefObject<HTMLDivElement | null>;
    minFirstPx: number;
    minSecondPx: number;
    onResize: (ratio: number, minRatio: number, maxRatio: number) => void;
    onReset: (minRatio: number, maxRatio: number) => void;
}

function getRatioBounds(totalSize: number, minFirstPx: number, minSecondPx: number) {
    if (totalSize <= 0) {
        return { minRatio: 0.15, maxRatio: 0.85 };
    }

    let minRatio = minFirstPx / totalSize;
    let maxRatio = 1 - minSecondPx / totalSize;

    if (minRatio > maxRatio) {
        const balanced = minFirstPx / (minFirstPx + minSecondPx);
        minRatio = balanced;
        maxRatio = balanced;
    }

    return { minRatio, maxRatio };
}

export function SplitDivider({
                                 direction,
                                 containerRef,
                                 minFirstPx,
                                 minSecondPx,
                                 onResize,
                                 onReset,
                             }: SplitDividerProps) {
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

            const totalSize = direction === 'row' ? rect.width : rect.height;
            if (totalSize <= 0) return;

            const { minRatio, maxRatio } = getRatioBounds(totalSize, minFirstPx, minSecondPx);
            const rawRatio =
                direction === 'row'
                    ? (e.clientX - rect.left) / totalSize
                    : (e.clientY - rect.top) / totalSize;

            onResize(rawRatio, minRatio, maxRatio);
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
    }, [isDragging, direction, containerRef, minFirstPx, minSecondPx, onResize]);

    const handleDoubleClick = () => {
        const rect = containerRef.current?.getBoundingClientRect();
        const totalSize = rect ? (direction === 'row' ? rect.width : rect.height) : 0;
        const { minRatio, maxRatio } = getRatioBounds(totalSize, minFirstPx, minSecondPx);
        onReset(minRatio, maxRatio);
    };

    const isRow = direction === 'row';

    return (
        <div
            onMouseDown={(e) => {
                e.preventDefault();
                setIsDragging(true);
            }}
            onDoubleClick={handleDoubleClick}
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