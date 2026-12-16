import { useEffect, useRef } from 'react';

export interface HotkeyHandlers {
    onCreateNote: () => void;
    onDeleteNote: () => void;
    onSummarize: () => void;
    onOcr: () => void;
    onUndo: () => void;
    onRedo: () => void;
}

function isEditableElement(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

export function useHotkeys(handlers: HotkeyHandlers, disabled: boolean = false) {
    const handlersRef = useRef(handlers);

    useEffect(() => {
        handlersRef.current = handlers;
    });

    useEffect(() => {
        if (disabled) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.repeat) return;

            // Ctrl+Z / Ctrl+Y для редактора (в обычных <input> вроде чата или переименования работает нативная отмена)
            if ((e.ctrlKey || e.metaKey) && !e.altKey) {
                if (e.target instanceof HTMLElement && e.target.tagName === 'INPUT') return;

                if (e.code === 'KeyZ' && !e.shiftKey) {
                    e.preventDefault();
                    handlersRef.current.onUndo();
                    return;
                }

                if (e.code === 'KeyY' || (e.code === 'KeyZ' && e.shiftKey)) {
                    e.preventDefault();
                    handlersRef.current.onRedo();
                    return;
                }
            }

            // Delete — удаление открытой заметки, только если курсор не стоит в поле ввода или тексте
            if (e.key === 'Delete' && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
                if (isEditableElement(e.target)) return;
                e.preventDefault();
                handlersRef.current.onDeleteNote();
                return;
            }

            // Alt + N / S / O
            if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;

            switch (e.code) {
                case 'KeyN':
                    e.preventDefault();
                    handlersRef.current.onCreateNote();
                    break;
                case 'KeyS':
                    e.preventDefault();
                    handlersRef.current.onSummarize();
                    break;
                case 'KeyO':
                    e.preventDefault();
                    handlersRef.current.onOcr();
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [disabled]);
}