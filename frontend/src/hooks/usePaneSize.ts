import { useEffect, useState, type RefObject } from 'react';
import { MIN_PANE_HEIGHT, MIN_PANE_WIDTH } from '../utils/layoutTree';

interface UsePaneSizeProps {
    paneRef: RefObject<HTMLDivElement | null>;
    isMaxPanes: boolean;
}

export function usePaneSize({ paneRef, isMaxPanes }: UsePaneSizeProps) {
    const [size, setSize] = useState({ width: 0, height: 0 });

    useEffect(() => {
        const element = paneRef.current;
        if (!element) return;

        const updateSize = () => {
            const rect = element.getBoundingClientRect();
            const width = Math.round(rect.width);
            const height = Math.round(rect.height);
            setSize((prev) =>
                prev.width === width && prev.height === height ? prev : { width, height }
            );
        };

        updateSize();

        const observer = new ResizeObserver(updateSize);
        observer.observe(element);

        return () => observer.disconnect();
    }, [paneRef]);

    const canSplitRow = !isMaxPanes && size.width >= MIN_PANE_WIDTH * 2;
    const canSplitColumn = !isMaxPanes && size.height >= MIN_PANE_HEIGHT * 2;

    return {
        width: size.width,
        height: size.height,
        canSplitRow,
        canSplitColumn,
    };
}