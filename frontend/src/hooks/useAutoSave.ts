import { useCallback, useEffect, useRef, useState } from 'react';

export type SaveStatus = 'idle' | 'unsaved' | 'saving' | 'saved' | 'error';

interface UseAutoSaveProps {
    noteId: string | null;
    title: string | null;
    content: string;
    savedContent: string | null;
    onSave: (
        noteId: string,
        content: string,
        title: string,
        options?: { keepalive?: boolean }
    ) => Promise<boolean>;
    intervalMs?: number;
    savedDisplayDuration?: number;
}

export function useAutoSave({
                                noteId,
                                title,
                                content,
                                savedContent,
                                onSave,
                                intervalMs = 60_000,
                                savedDisplayDuration = 2000,
                            }: UseAutoSaveProps) {
    const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
    const timerRef = useRef<number | null>(null);
    const savedResetTimerRef = useRef<number | null>(null);
    const savingIndicatorTimerRef = useRef<number | null>(null);
    const lastFlushedRef = useRef<{ noteId: string; content: string } | null>(null);

    const isDirty = Boolean(
        noteId &&
        title !== null &&
        savedContent !== null &&
        content !== savedContent
    );

    const latestRef = useRef({
        noteId,
        title,
        content,
        isDirty,
        onSave,
    });

    useEffect(() => {
        latestRef.current = {
            noteId,
            title,
            content,
            isDirty,
            onSave,
        };
    });

    useEffect(() => {
        if (
            lastFlushedRef.current &&
            (lastFlushedRef.current.noteId !== noteId || lastFlushedRef.current.content !== content)
        ) {
            lastFlushedRef.current = null;
        }
    }, [noteId, content]);

    const clearAutoSaveTimer = useCallback(() => {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    const clearSavedResetTimer = useCallback(() => {
        if (savedResetTimerRef.current !== null) {
            window.clearTimeout(savedResetTimerRef.current);
            savedResetTimerRef.current = null;
        }
    }, []);

    const clearSavingIndicatorTimer = useCallback(() => {
        if (savingIndicatorTimerRef.current !== null) {
            window.clearTimeout(savingIndicatorTimerRef.current);
            savingIndicatorTimerRef.current = null;
        }
    }, []);

    const cancelAutoSave = useCallback(() => {
        clearAutoSaveTimer();
        clearSavedResetTimer();
        clearSavingIndicatorTimer();
    }, [clearAutoSaveTimer, clearSavedResetTimer, clearSavingIndicatorTimer]);

    const performSave = useCallback(
        async (
            targetId: string,
            targetContent: string,
            targetTitle: string,
            keepalive: boolean = false
        ): Promise<boolean> => {
            cancelAutoSave();

            if (!keepalive) {
                savingIndicatorTimerRef.current = window.setTimeout(() => {
                    savingIndicatorTimerRef.current = null;
                    setSaveStatus('saving');
                }, 200);
            }

            const ok = await latestRef.current.onSave(targetId, targetContent, targetTitle, {
                keepalive,
            });

            clearSavingIndicatorTimer();

            if (!ok) {
                lastFlushedRef.current = null;
            }

            if (!keepalive && latestRef.current.noteId === targetId) {
                if (!ok) {
                    setSaveStatus('error');
                } else if (latestRef.current.content === targetContent) {
                    setSaveStatus('saved');
                    clearSavedResetTimer();
                    savedResetTimerRef.current = window.setTimeout(() => {
                        savedResetTimerRef.current = null;
                        setSaveStatus((prev) => (prev === 'saved' ? 'idle' : prev));
                    }, savedDisplayDuration);
                } else {
                    setSaveStatus('unsaved');
                }
            }

            return ok;
        },
        [cancelAutoSave, clearSavedResetTimer, clearSavingIndicatorTimer, savedDisplayDuration]
    );

    const flushSave = useCallback(
        async (keepalive: boolean = false): Promise<boolean> => {
            const current = latestRef.current;
            if (!current.noteId || current.title === null || !current.isDirty) {
                clearAutoSaveTimer();
                return true;
            }

            if (
                keepalive &&
                lastFlushedRef.current?.noteId === current.noteId &&
                lastFlushedRef.current?.content === current.content
            ) {
                return true;
            }

            if (keepalive) {
                lastFlushedRef.current = {
                    noteId: current.noteId,
                    content: current.content,
                };
            }

            return performSave(current.noteId, current.content, current.title, keepalive);
        },
        [clearAutoSaveTimer, performSave]
    );

    const saveNow = useCallback(async (): Promise<boolean> => {
        const current = latestRef.current;
        if (!current.noteId || current.title === null) return false;
        return performSave(current.noteId, current.content, current.title, false);
    }, [performSave]);

    useEffect(() => {
        cancelAutoSave();
        lastFlushedRef.current = null;
        setSaveStatus('idle');
    }, [noteId, cancelAutoSave]);

    useEffect(() => {
        if (!noteId || !isDirty) {
            clearAutoSaveTimer();
            setSaveStatus((prev) => (prev === 'unsaved' ? 'idle' : prev));
            return;
        }

        clearSavedResetTimer();
        setSaveStatus((prev) => (prev === 'saving' ? prev : 'unsaved'));

        // Запускаем 60-секундный таймер от первого изменения и не сбрасываем его при наборе
        if (timerRef.current === null) {
            timerRef.current = window.setTimeout(() => {
                timerRef.current = null;
                const current = latestRef.current;
                if (current.noteId && current.title !== null && current.isDirty) {
                    void performSave(current.noteId, current.content, current.title, false);
                }
            }, intervalMs);
        }
    }, [noteId, content, savedContent, isDirty, intervalMs, clearAutoSaveTimer, clearSavedResetTimer, performSave]);

    useEffect(() => {
        return cancelAutoSave;
    }, [cancelAutoSave]);

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                void flushSave(true);
            }
        };

        const handlePageHide = () => {
            void flushSave(true);
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('pagehide', handlePageHide);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('pagehide', handlePageHide);
        };
    }, [flushSave]);

    return {
        saveStatus,
        isDirty,
        saveNow,
        flushSave,
        cancelAutoSave,
    };
}