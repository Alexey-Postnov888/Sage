import { useCallback, useEffect, useRef, useState } from 'react';
import type { Note } from '../types';
import type { SaveStatus } from './useAutoSave';

interface UseMultiAutoSaveProps {
    notes: Note[];
    drafts: Record<string, string>;
    onSave: (
        noteId: string,
        content: string,
        title: string,
        options?: { keepalive?: boolean }
    ) => Promise<boolean>;
    intervalMs?: number;
    savedDisplayDuration?: number;
}

export function useMultiAutoSave({
                                     notes,
                                     drafts,
                                     onSave,
                                     intervalMs = 60_000,
                                     savedDisplayDuration = 2000,
                                 }: UseMultiAutoSaveProps) {
    const [statuses, setStatuses] = useState<Record<string, SaveStatus>>({});

    const autoSaveTimersRef = useRef<Record<string, number>>({});
    const savedResetTimersRef = useRef<Record<string, number>>({});
    const savingIndicatorTimersRef = useRef<Record<string, number>>({});
    const lastFlushedRef = useRef<Record<string, string>>({});

    const latestRef = useRef({ notes, drafts, onSave });
    useEffect(() => {
        latestRef.current = { notes, drafts, onSave };
    });

    const setNoteStatus = useCallback(
        (noteId: string, updater: SaveStatus | ((prev: SaveStatus) => SaveStatus)) => {
            setStatuses((prev) => {
                const current = prev[noteId] ?? 'idle';
                const next = typeof updater === 'function' ? updater(current) : updater;
                if (next === current) return prev;
                if (next === 'idle') {
                    if (!(noteId in prev)) return prev;
                    const copy = { ...prev };
                    delete copy[noteId];
                    return copy;
                }
                return { ...prev, [noteId]: next };
            });
        },
        []
    );

    const clearAutoSaveTimer = useCallback((noteId: string) => {
        const timer = autoSaveTimersRef.current[noteId];
        if (timer !== undefined) {
            window.clearTimeout(timer);
            delete autoSaveTimersRef.current[noteId];
        }
    }, []);

    const clearSavedResetTimer = useCallback((noteId: string) => {
        const timer = savedResetTimersRef.current[noteId];
        if (timer !== undefined) {
            window.clearTimeout(timer);
            delete savedResetTimersRef.current[noteId];
        }
    }, []);

    const clearSavingIndicatorTimer = useCallback((noteId: string) => {
        const timer = savingIndicatorTimersRef.current[noteId];
        if (timer !== undefined) {
            window.clearTimeout(timer);
            delete savingIndicatorTimersRef.current[noteId];
        }
    }, []);

    const cancelNoteAutoSave = useCallback(
        (noteId: string) => {
            clearAutoSaveTimer(noteId);
            clearSavedResetTimer(noteId);
            clearSavingIndicatorTimer(noteId);
            delete lastFlushedRef.current[noteId];
        },
        [clearAutoSaveTimer, clearSavedResetTimer, clearSavingIndicatorTimer]
    );

    const performSave = useCallback(
        async (
            noteId: string,
            targetContent: string,
            targetTitle: string,
            keepalive: boolean = false
        ): Promise<boolean> => {
            clearAutoSaveTimer(noteId);
            clearSavedResetTimer(noteId);
            clearSavingIndicatorTimer(noteId);

            if (!keepalive) {
                savingIndicatorTimersRef.current[noteId] = window.setTimeout(() => {
                    delete savingIndicatorTimersRef.current[noteId];
                    setNoteStatus(noteId, 'saving');
                }, 200);
            }

            const ok = await latestRef.current.onSave(noteId, targetContent, targetTitle, {
                keepalive,
            });

            clearSavingIndicatorTimer(noteId);

            if (!ok) {
                delete lastFlushedRef.current[noteId];
            }

            if (!keepalive) {
                const currentNote = latestRef.current.notes.find((n) => n.id === noteId);
                if (!currentNote) return ok;

                const latestContent = latestRef.current.drafts[noteId] ?? currentNote.content;

                if (!ok) {
                    setNoteStatus(noteId, 'error');
                } else if (latestContent === targetContent) {
                    setNoteStatus(noteId, 'saved');
                    clearSavedResetTimer(noteId);
                    savedResetTimersRef.current[noteId] = window.setTimeout(() => {
                        delete savedResetTimersRef.current[noteId];
                        setNoteStatus(noteId, (prev) => (prev === 'saved' ? 'idle' : prev));
                    }, savedDisplayDuration);
                } else {
                    setNoteStatus(noteId, 'unsaved');
                }
            }

            return ok;
        },
        [
            clearAutoSaveTimer,
            clearSavedResetTimer,
            clearSavingIndicatorTimer,
            savedDisplayDuration,
            setNoteStatus,
        ]
    );

    const flushNoteSave = useCallback(
        async (noteId: string, keepalive: boolean = false): Promise<boolean> => {
            const note = latestRef.current.notes.find((n) => n.id === noteId);
            const draft = latestRef.current.drafts[noteId];

            if (!note || draft === undefined || draft === note.content) {
                clearAutoSaveTimer(noteId);
                return true;
            }

            if (keepalive && lastFlushedRef.current[noteId] === draft) {
                return true;
            }

            if (keepalive) {
                lastFlushedRef.current[noteId] = draft;
            }

            return performSave(noteId, draft, note.title, keepalive);
        },
        [clearAutoSaveTimer, performSave]
    );

    const flushAllDirty = useCallback(
        async (keepalive: boolean = false): Promise<void> => {
            const dirtyIds = Object.keys(latestRef.current.drafts);
            await Promise.all(dirtyIds.map((id) => flushNoteSave(id, keepalive)));
        },
        [flushNoteSave]
    );

    const saveNoteNow = useCallback(
        async (noteId: string): Promise<boolean> => {
            const note = latestRef.current.notes.find((n) => n.id === noteId);
            if (!note) return false;

            const currentContent = latestRef.current.drafts[noteId] ?? note.content;
            return performSave(noteId, currentContent, note.title, false);
        },
        [performSave]
    );

    useEffect(() => {
        const noteIds = new Set(notes.map((n) => n.id));

        for (const trackedId of Object.keys(autoSaveTimersRef.current)) {
            if (!noteIds.has(trackedId)) {
                cancelNoteAutoSave(trackedId);
            }
        }

        for (const note of notes) {
            const draft = drafts[note.id];
            const isDirty = draft !== undefined && draft !== note.content;

            if (!isDirty) {
                clearAutoSaveTimer(note.id);
                delete lastFlushedRef.current[note.id];
                setNoteStatus(note.id, (prev) => (prev === 'unsaved' ? 'idle' : prev));
                continue;
            }

            if (
                lastFlushedRef.current[note.id] !== undefined &&
                lastFlushedRef.current[note.id] !== draft
            ) {
                delete lastFlushedRef.current[note.id];
            }

            clearSavedResetTimer(note.id);
            setNoteStatus(note.id, (prev) => (prev === 'saving' ? prev : 'unsaved'));

            if (autoSaveTimersRef.current[note.id] === undefined) {
                autoSaveTimersRef.current[note.id] = window.setTimeout(() => {
                    delete autoSaveTimersRef.current[note.id];
                    void flushNoteSave(note.id, false);
                }, intervalMs);
            }
        }
    }, [
        notes,
        drafts,
        intervalMs,
        cancelNoteAutoSave,
        clearAutoSaveTimer,
        clearSavedResetTimer,
        flushNoteSave,
        setNoteStatus,
    ]);

    useEffect(() => {
        return () => {
            Object.values(autoSaveTimersRef.current).forEach((t) => window.clearTimeout(t));
            Object.values(savedResetTimersRef.current).forEach((t) => window.clearTimeout(t));
            Object.values(savingIndicatorTimersRef.current).forEach((t) => window.clearTimeout(t));
        };
    }, []);

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                void flushAllDirty(true);
            }
        };

        const handlePageHide = () => {
            void flushAllDirty(true);
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('pagehide', handlePageHide);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('pagehide', handlePageHide);
        };
    }, [flushAllDirty]);

    const getSaveStatus = useCallback(
        (noteId: string | null): SaveStatus => {
            if (!noteId) return 'idle';
            return statuses[noteId] ?? 'idle';
        },
        [statuses]
    );

    return {
        getSaveStatus,
        saveNoteNow,
        flushNoteSave,
        flushAllDirty,
        cancelNoteAutoSave,
    };
}