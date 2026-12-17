import { useCallback, useEffect, useRef, useState } from 'react';

export type ResizeSide = 'left' | 'right';

const STORAGE_WIDTH_KEY = 'sage_editor_width';
const STORAGE_FULL_WIDTH_KEY = 'sage_editor_full_width';

const DEFAULT_WIDTH = 760;
const MIN_WIDTH = 480;

function readInitialWidth(): number {
    try {
        const raw = localStorage.getItem(STORAGE_WIDTH_KEY);
        const parsed = raw ? Number(raw) : NaN;
        if (!Number.isNaN(parsed) && parsed >= MIN_WIDTH) {
            return parsed;
        }
    } catch {
        // игнорируем ошибки доступа к localStorage
    }
    return DEFAULT_WIDTH;
}

function readInitialFullWidth(): boolean {
    try {
        return localStorage.getItem(STORAGE_FULL_WIDTH_KEY) === 'true';
    } catch {
        return false;
    }
}

export function useEditorWidth() {
    const [width, setWidth] = useState<number>(readInitialWidth);
    const [isFullWidth, setIsFullWidth] = useState<boolean>(readInitialFullWidth);
    const [isResizing, setIsResizing] = useState(false);

    const dragStateRef = useRef<{
        side: ResizeSide;
        startX: number;
        startWidth: number;
        maxWidth: number;
    } | null>(null);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_WIDTH_KEY, String(width));
        } catch {
            // игнорируем
        }
    }, [width]);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_FULL_WIDTH_KEY, String(isFullWidth));
        } catch {
            // игнорируем
        }
    }, [isFullWidth]);

    const startResize = useCallback(
        (side: ResizeSide, clientX: number, currentWidth: number, maxWidth: number) => {
            dragStateRef.current = {
                side,
                startX: clientX,
                startWidth: currentWidth,
                maxWidth: Math.max(MIN_WIDTH, maxWidth),
            };
            setIsResizing(true);
        },
        []
    );

    const resetWidth = useCallback(() => {
        setIsFullWidth(false);
        setWidth(DEFAULT_WIDTH);
    }, []);

    const toggleFullWidth = useCallback(() => {
        setIsFullWidth((prev) => !prev);
    }, []);

    useEffect(() => {
        if (!isResizing) return;

        const prevCursor = document.body.style.cursor;
        const prevUserSelect = document.body.style.userSelect;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';

        const handleMouseMove = (e: MouseEvent) => {
            const drag = dragStateRef.current;
            if (!drag) return;

            const delta = drag.side === 'right'
                ? (e.clientX - drag.startX) * 2
                : (drag.startX - e.clientX) * 2;

            const nextWidth = Math.round(
                Math.min(drag.maxWidth, Math.max(MIN_WIDTH, drag.startWidth + delta))
            );
            setWidth(nextWidth);
        };

        const handleMouseUp = () => {
            dragStateRef.current = null;
            setIsResizing(false);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);

        return () => {
            document.body.style.cursor = prevCursor;
            document.body.style.userSelect = prevUserSelect;
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isResizing]);

    return {
        width,
        isFullWidth,
        isResizing,
        startResize,
        resetWidth,
        toggleFullWidth,
    };
}