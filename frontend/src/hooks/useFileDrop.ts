import { useEffect, useRef, useState, type DragEvent } from 'react';

interface UseFileDropProps {
    onFilesDrop: (files: File[]) => void;
    disabled?: boolean;
}

function isFileDrag(e: DragEvent): boolean {
    return Array.from(e.dataTransfer.types).includes('Files');
}

export function useFileDrop({ onFilesDrop, disabled = false }: UseFileDropProps) {
    const [isDragging, setIsDragging] = useState(false);
    const dragCounterRef = useRef(0);

    useEffect(() => {
        if (disabled) {
            dragCounterRef.current = 0;
            setIsDragging(false);
        }
    }, [disabled]);

    const handleDragEnter = (e: DragEvent) => {
        if (disabled || !isFileDrag(e)) return;
        e.preventDefault();
        e.stopPropagation();

        dragCounterRef.current += 1;
        setIsDragging(true);
    };

    const handleDragOver = (e: DragEvent) => {
        if (disabled || !isFileDrag(e)) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'copy';
    };

    const handleDragLeave = (e: DragEvent) => {
        if (disabled || !isFileDrag(e)) return;
        e.preventDefault();
        e.stopPropagation();

        dragCounterRef.current -= 1;
        if (dragCounterRef.current <= 0) {
            dragCounterRef.current = 0;
            setIsDragging(false);
        }
    };

    const handleDrop = (e: DragEvent) => {
        if (disabled || !isFileDrag(e)) return;
        e.preventDefault();
        e.stopPropagation();

        dragCounterRef.current = 0;
        setIsDragging(false);

        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) {
            onFilesDrop(files);
        }
    };

    return {
        isDragging,
        dragHandlers: {
            onDragEnter: handleDragEnter,
            onDragOver: handleDragOver,
            onDragLeave: handleDragLeave,
            onDrop: handleDrop,
        },
    };
}