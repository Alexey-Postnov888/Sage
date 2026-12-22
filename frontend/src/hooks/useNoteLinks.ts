import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { graphCommands, type NoteLinkDto } from '../api/commands';
import { DEFAULT_USER_ID } from '../api/constants';

function dedupeLinks(items: NoteLinkDto[]): NoteLinkDto[] {
    const byPair = new Map<string, NoteLinkDto>();
    for (const item of items) {
        if (!item.sourceNoteId || !item.targetNoteId || item.sourceNoteId === item.targetNoteId) {
            continue;
        }
        const key = `${item.projectId}::${item.sourceNoteId}::${item.targetNoteId}`;
        byPair.set(key, item);
    }
    return Array.from(byPair.values());
}

function isAbortError(err: unknown): boolean {
    return err instanceof DOMException && err.name === 'AbortError';
}

function getErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof Error && err.message) {
        return err.message;
    }
    return fallback;
}

export function useNoteLinks(projectId: string | null, extraProjectIds?: string[]) {
    const [links, setLinks] = useState<NoteLinkDto[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const linksRef = useRef<NoteLinkDto[]>([]);
    linksRef.current = links;

    const loadRequestIdRef = useRef(0);

    const projectIdsToLoad = useMemo(() => {
        const set = new Set<string>();
        if (projectId) set.add(projectId);
        if (extraProjectIds) {
            for (const id of extraProjectIds) {
                if (id) set.add(id);
            }
        }
        return Array.from(set);
    }, [projectId, extraProjectIds]);

    const projectIdsKey = projectIdsToLoad.join(',');

    const applyLinks = useCallback((next: NoteLinkDto[]) => {
        const cleaned = dedupeLinks(next);
        linksRef.current = cleaned;
        setLinks(cleaned);
    }, []);

    const clearError = useCallback(() => {
        setError(null);
    }, []);

    const refreshLinks = useCallback(
        async (signal?: AbortSignal) => {
            const ids = projectIdsKey ? projectIdsKey.split(',') : [];
            if (ids.length === 0) {
                applyLinks([]);
                setIsLoading(false);
                return;
            }

            const requestId = ++loadRequestIdRef.current;
            setIsLoading(true);
            setError(null);

            try {
                const results = await Promise.allSettled(
                    ids.map((id) => graphCommands.getByProject(id, { signal }))
                );
                if (requestId !== loadRequestIdRef.current) return;

                const merged: NoteLinkDto[] = [];
                let firstError: unknown = null;

                for (const res of results) {
                    if (res.status === 'fulfilled' && Array.isArray(res.value)) {
                        merged.push(...res.value);
                    } else if (res.status === 'rejected' && !isAbortError(res.reason)) {
                        firstError ??= res.reason;
                    }
                }

                applyLinks(merged);
                if (firstError && merged.length === 0) {
                    setError(getErrorMessage(firstError, 'Не удалось загрузить связи заметок.'));
                }
            } catch (err: unknown) {
                if (isAbortError(err) || requestId !== loadRequestIdRef.current) return;
                setError(getErrorMessage(err, 'Не удалось загрузить связи заметок.'));
            } finally {
                if (requestId === loadRequestIdRef.current) {
                    setIsLoading(false);
                }
            }
        },
        [projectIdsKey, applyLinks]
    );

    useEffect(() => {
        const controller = new AbortController();
        void refreshLinks(controller.signal);
        return () => controller.abort();
    }, [refreshLinks]);

    const setLinksForNote = useCallback(
        async (
            sourceNoteId: string,
            targetNoteIds: string[],
            overrideProjectId?: string | null
        ): Promise<boolean> => {
            const resolvedProjectId = overrideProjectId ?? projectId;
            if (!resolvedProjectId || !sourceNoteId) return false;

            const uniqueTargets = Array.from(
                new Set(targetNoteIds.filter((id) => Boolean(id) && id !== sourceNoteId))
            );

            const previous = linksRef.current;
            const preserved = previous.filter(
                (l) => !(l.projectId === resolvedProjectId && l.sourceNoteId === sourceNoteId)
            );
            const existingByTarget = new Map(
                previous
                    .filter(
                        (l) => l.projectId === resolvedProjectId && l.sourceNoteId === sourceNoteId
                    )
                    .map((l) => [l.targetNoteId, l])
            );

            const now = new Date().toISOString();
            const optimisticForSource: NoteLinkDto[] = uniqueTargets.map((targetNoteId) => {
                const existing = existingByTarget.get(targetNoteId);
                if (existing) return existing;
                return {
                    id: `temp-${sourceNoteId}-${targetNoteId}`,
                    projectId: resolvedProjectId,
                    sourceNoteId,
                    targetNoteId,
                    userId: DEFAULT_USER_ID,
                    label: null,
                    createdAt: now,
                };
            });

            applyLinks([...preserved, ...optimisticForSource]);
            setIsSaving(true);
            setError(null);

            try {
                const updated = await graphCommands.setForNote(
                    resolvedProjectId,
                    sourceNoteId,
                    uniqueTargets
                );
                if (Array.isArray(updated)) {
                    const otherProjects = linksRef.current.filter(
                        (l) => l.projectId !== resolvedProjectId
                    );
                    applyLinks([...otherProjects, ...updated]);
                }
                return true;
            } catch (err: unknown) {
                applyLinks(previous);
                setError(getErrorMessage(err, 'Не удалось сохранить связи заметки.'));
                return false;
            } finally {
                setIsSaving(false);
            }
        },
        [projectId, applyLinks]
    );

    const createLink = useCallback(
        async (
            sourceNoteId: string,
            targetNoteId: string,
            label: string | null = null,
            overrideProjectId?: string | null
        ): Promise<boolean> => {
            const resolvedProjectId = overrideProjectId ?? projectId;
            if (
                !resolvedProjectId ||
                !sourceNoteId ||
                !targetNoteId ||
                sourceNoteId === targetNoteId
            ) {
                return false;
            }

            const previous = linksRef.current;
            const existing = previous.find(
                (l) =>
                    l.projectId === resolvedProjectId &&
                    l.sourceNoteId === sourceNoteId &&
                    l.targetNoteId === targetNoteId
            );

            if (existing && existing.label === label) return true;

            const tempId = existing?.id ?? `temp-${sourceNoteId}-${targetNoteId}`;
            const optimistic: NoteLinkDto = existing
                ? { ...existing, label }
                : {
                    id: tempId,
                    projectId: resolvedProjectId,
                    sourceNoteId,
                    targetNoteId,
                    userId: DEFAULT_USER_ID,
                    label,
                    createdAt: new Date().toISOString(),
                };

            applyLinks(
                existing
                    ? previous.map((l) => (l.id === existing.id ? optimistic : l))
                    : [...previous, optimistic]
            );
            setIsSaving(true);
            setError(null);

            try {
                const saved = await graphCommands.create(
                    resolvedProjectId,
                    sourceNoteId,
                    targetNoteId,
                    label
                );
                if (saved) {
                    applyLinks(
                        linksRef.current.map((l) =>
                            l.id === tempId ||
                            (l.projectId === resolvedProjectId &&
                                l.sourceNoteId === sourceNoteId &&
                                l.targetNoteId === targetNoteId)
                                ? saved
                                : l
                        )
                    );
                }
                return true;
            } catch (err: unknown) {
                applyLinks(previous);
                setError(getErrorMessage(err, 'Не удалось создать связь между заметками.'));
                return false;
            } finally {
                setIsSaving(false);
            }
        },
        [projectId, applyLinks]
    );

    const updateLinkLabel = useCallback(
        (
            sourceNoteId: string,
            targetNoteId: string,
            label: string | null,
            overrideProjectId?: string | null
        ): Promise<boolean> => {
            const trimmed = label?.trim() ? label.trim() : null;
            return createLink(sourceNoteId, targetNoteId, trimmed, overrideProjectId);
        },
        [createLink]
    );

    const deleteLink = useCallback(
        async (
            sourceNoteId: string,
            targetNoteId: string,
            overrideProjectId?: string | null
        ): Promise<boolean> => {
            const existing = linksRef.current.find(
                (l) =>
                    l.sourceNoteId === sourceNoteId &&
                    l.targetNoteId === targetNoteId &&
                    (!overrideProjectId || l.projectId === overrideProjectId)
            );
            const resolvedProjectId = overrideProjectId ?? existing?.projectId ?? projectId;
            if (!resolvedProjectId || !sourceNoteId || !targetNoteId) return false;

            const previous = linksRef.current;
            applyLinks(
                previous.filter(
                    (l) =>
                        !(
                            l.projectId === resolvedProjectId &&
                            l.sourceNoteId === sourceNoteId &&
                            l.targetNoteId === targetNoteId
                        )
                )
            );
            setIsSaving(true);
            setError(null);

            try {
                await graphCommands.delete(resolvedProjectId, sourceNoteId, targetNoteId);
                return true;
            } catch (err: unknown) {
                applyLinks(previous);
                setError(getErrorMessage(err, 'Не удалось удалить связь.'));
                return false;
            } finally {
                setIsSaving(false);
            }
        },
        [projectId, applyLinks]
    );

    const unlinkAllForNote = useCallback(
        async (noteId: string): Promise<boolean> => {
            if (!noteId) return false;

            const previous = linksRef.current;
            const hasLinks = previous.some(
                (l) => l.sourceNoteId === noteId || l.targetNoteId === noteId
            );
            if (!hasLinks) return true;

            applyLinks(
                previous.filter((l) => l.sourceNoteId !== noteId && l.targetNoteId !== noteId)
            );
            setIsSaving(true);
            setError(null);

            try {
                await graphCommands.cleanupForNote(noteId);
                return true;
            } catch (err: unknown) {
                applyLinks(previous);
                setError(getErrorMessage(err, 'Не удалось отвязать заметку.'));
                return false;
            } finally {
                setIsSaving(false);
            }
        },
        [applyLinks]
    );

    const cleanupNoteLinks = useCallback(
        async (noteId: string): Promise<void> => {
            if (!noteId) return;
            applyLinks(
                linksRef.current.filter(
                    (l) => l.sourceNoteId !== noteId && l.targetNoteId !== noteId
                )
            );
            try {
                await graphCommands.cleanupForNote(noteId);
            } catch {
                // Очистка связей удалённой заметки не должна блокировать основной UI
            }
        },
        [applyLinks]
    );

    const getManualTargetIds = useCallback(
        (noteId: string | null): string[] => {
            if (!noteId) return [];
            return links
                .filter((l) => l.sourceNoteId === noteId)
                .map((l) => l.targetNoteId);
        },
        [links]
    );

    const getManualBacklinkSourceIds = useCallback(
        (noteId: string | null): string[] => {
            if (!noteId) return [];
            return links
                .filter((l) => l.targetNoteId === noteId)
                .map((l) => l.sourceNoteId);
        },
        [links]
    );

    const manualLinkCount = useMemo(() => links.length, [links]);

    return {
        links,
        manualLinkCount,
        isLoading,
        isSaving,
        error,
        clearError,
        refreshLinks,
        setLinksForNote,
        createLink,
        updateLinkLabel,
        deleteLink,
        unlinkAllForNote,
        cleanupNoteLinks,
        getManualTargetIds,
        getManualBacklinkSourceIds,
    };
}