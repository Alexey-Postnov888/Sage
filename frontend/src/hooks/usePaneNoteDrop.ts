import { useEffect, useState, type DragEvent, type RefObject } from 'react';
import { NOTE_DRAG_MIME } from './useNoteDragAndDrop';
import type { SplitDirection, SplitPlacement } from '../utils/layoutTree';

export type PaneDropZone = 'tab' | 'center' | 'left' | 'right' | 'top' | 'bottom' | null;

interface UsePaneNoteDropProps {
    paneRef: RefObject<HTMLDivElement | null>;
    bodyRef: RefObject<HTMLDivElement | null>;
    canSplitRow: boolean;
    canSplitColumn: boolean;
    onOpenInNewTab: (noteId: string) => void;
    onSplitWithNote: (
        direction: SplitDirection,
        noteId: string,
        placement: SplitPlacement
    ) => void;
}

function isNoteDrag(e: DragEvent): boolean {
    return Array.from(e.dataTransfer.types).includes(NOTE_DRAG_MIME);
}

function detectBodyDropZone(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    canSplitRow: boolean,
    canSplitColumn: boolean
): Exclude<PaneDropZone, 'tab' | null> {
    const edgeX = Math.min(rect.width * 0.25, 240);
    const edgeY = Math.min(rect.height * 0.25, 180);

    const candidates: Array<{ zone: 'left' | 'right' | 'top' | 'bottom'; score: number }> = [];

    if (canSplitRow && edgeX > 0) {
        const leftDist = clientX - rect.left;
        const rightDist = rect.right - clientX;
        if (leftDist >= 0 && leftDist <= edgeX) {
            candidates.push({ zone: 'left', score: leftDist / edgeX });
        }
        if (rightDist >= 0 && rightDist <= edgeX) {
            candidates.push({ zone: 'right', score: rightDist / edgeX });
        }
    }

    if (canSplitColumn && edgeY > 0) {
        const topDist = clientY - rect.top;
        const bottomDist = rect.bottom - clientY;
        if (topDist >= 0 && topDist <= edgeY) {
            candidates.push({ zone: 'top', score: topDist / edgeY });
        }
        if (bottomDist >= 0 && bottomDist <= edgeY) {
            candidates.push({ zone: 'bottom', score: bottomDist / edgeY });
        }
    }

    if (candidates.length === 0) return 'center';

    candidates.sort((a, b) => a.score - b.score);
    return candidates[0].zone;
}

export function usePaneNoteDrop({
                                    paneRef,
                                    bodyRef,
                                    canSplitRow,
                                    canSplitColumn,
                                    onOpenInNewTab,
                                    onSplitWithNote,
                                }: UsePaneNoteDropProps) {
    const [dropZone, setDropZone] = useState<PaneDropZone>(null);

    useEffect(() => {
        if (!dropZone) return;

        const clear = () => setDropZone(null);
        window.addEventListener('dragend', clear);
        window.addEventListener('drop', clear);

        return () => {
            window.removeEventListener('dragend', clear);
            window.removeEventListener('drop', clear);
        };
    }, [dropZone]);

    const handlePaneDragLeave = (e: DragEvent) => {
        const rect = paneRef.current?.getBoundingClientRect();
        if (!rect) {
            setDropZone(null);
            return;
        }

        const isOutside =
            e.clientX <= rect.left ||
            e.clientX >= rect.right ||
            e.clientY <= rect.top ||
            e.clientY >= rect.bottom;

        if (isOutside) {
            setDropZone(null);
        }
    };

    const handleTabBarDragOver = (e: DragEvent) => {
        if (!isNoteDrag(e)) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'copy';

        if (dropZone !== 'tab') {
            setDropZone('tab');
        }
    };

    const handleTabBarDrop = (e: DragEvent) => {
        if (!isNoteDrag(e)) return;
        e.preventDefault();
        e.stopPropagation();
        setDropZone(null);

        const noteId = e.dataTransfer.getData(NOTE_DRAG_MIME);
        if (noteId) {
            onOpenInNewTab(noteId);
        }
    };

    const handleBodyDragOver = (e: DragEvent) => {
        if (!isNoteDrag(e)) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'copy';

        const rect = bodyRef.current?.getBoundingClientRect();
        if (!rect) return;

        const nextZone = detectBodyDropZone(
            e.clientX,
            e.clientY,
            rect,
            canSplitRow,
            canSplitColumn
        );
        if (dropZone !== nextZone) {
            setDropZone(nextZone);
        }
    };

    const handleBodyDrop = (e: DragEvent) => {
        if (!isNoteDrag(e)) return;
        e.preventDefault();
        e.stopPropagation();

        const rect = bodyRef.current?.getBoundingClientRect();
        const finalZone = rect
            ? detectBodyDropZone(e.clientX, e.clientY, rect, canSplitRow, canSplitColumn)
            : 'center';

        setDropZone(null);

        const noteId = e.dataTransfer.getData(NOTE_DRAG_MIME);
        if (!noteId) return;

        switch (finalZone) {
            case 'left':
                onSplitWithNote('row', noteId, 'before');
                break;
            case 'right':
                onSplitWithNote('row', noteId, 'after');
                break;
            case 'top':
                onSplitWithNote('column', noteId, 'before');
                break;
            case 'bottom':
                onSplitWithNote('column', noteId, 'after');
                break;
            case 'center':
                onOpenInNewTab(noteId);
                break;
        }
    };

    return {
        dropZone,
        handlePaneDragLeave,
        handleTabBarDragOver,
        handleTabBarDrop,
        handleBodyDragOver,
        handleBodyDrop,
    };
}