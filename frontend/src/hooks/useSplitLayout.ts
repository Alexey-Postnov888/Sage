import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Note } from '../types';
import {
    MAX_PANES,
    createLeaf,
    createTab,
    findLeaf,
    getAllLeaves,
    isValidLayoutNode,
    reconcileLayoutWithNotes,
    removeLeaf,
    splitLeaf,
    updateLeaf,
    updateSplitRatio,
    type LayoutNode,
    type SplitDirection,
    type SplitPlacement,
} from '../utils/layoutTree';

const LAYOUT_STORAGE_KEY = 'sage_split_layout_v1';

interface SplitLayoutState {
    root: LayoutNode;
    activePaneId: string;
}

interface UseSplitLayoutProps {
    notes: Note[];
    isLoading: boolean;
    fallbackNoteId: string | null;
    onBeforeLeaveNote?: (noteId: string) => void;
}

function readInitialLayout(): SplitLayoutState {
    try {
        const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw) as Partial<SplitLayoutState>;
            if (isValidLayoutNode(parsed.root)) {
                const leaves = getAllLeaves(parsed.root);
                if (leaves.length > 0) {
                    const activePaneId =
                        typeof parsed.activePaneId === 'string' &&
                        leaves.some((l) => l.id === parsed.activePaneId)
                            ? parsed.activePaneId
                            : leaves[0].id;
                    return { root: parsed.root, activePaneId };
                }
            }
        }
    } catch {
        // игнорируем повреждённое состояние в localStorage
    }

    const leaf = createLeaf(null);
    return { root: leaf, activePaneId: leaf.id };
}

export function useSplitLayout({
                                   notes,
                                   isLoading,
                                   fallbackNoteId,
                                   onBeforeLeaveNote,
                               }: UseSplitLayoutProps) {
    const [layout, setLayout] = useState<SplitLayoutState>(readInitialLayout);
    const [isReady, setIsReady] = useState(false);

    const hasInitializedRef = useRef(false);
    const onBeforeLeaveNoteRef = useRef(onBeforeLeaveNote);
    onBeforeLeaveNoteRef.current = onBeforeLeaveNote;

    useEffect(() => {
        if (isLoading) return;

        const validIds = new Set(notes.map((n) => n.id));
        const fallback =
            (fallbackNoteId && validIds.has(fallbackNoteId) ? fallbackNoteId : null) ??
            notes[0]?.id ??
            null;

        setLayout((prev) => {
            const reconciled = reconcileLayoutWithNotes(prev.root, validIds);
            let nextRoot = reconciled ?? createLeaf(fallback);

            if (!hasInitializedRef.current) {
                hasInitializedRef.current = true;
                const leaves = getAllLeaves(nextRoot);
                const isSingleEmptyTab =
                    leaves.length === 1 &&
                    leaves[0].tabs.length === 1 &&
                    leaves[0].tabs[0].noteId === null;

                if (isSingleEmptyTab && fallback) {
                    nextRoot = createLeaf(fallback);
                }
            }

            const leaves = getAllLeaves(nextRoot);
            const nextActivePaneId = leaves.some((l) => l.id === prev.activePaneId)
                ? prev.activePaneId
                : leaves[0].id;

            if (nextRoot === prev.root && nextActivePaneId === prev.activePaneId) {
                return prev;
            }

            return { root: nextRoot, activePaneId: nextActivePaneId };
        });

        setIsReady(true);
    }, [notes, isLoading, fallbackNoteId]);

    useEffect(() => {
        if (!isReady) return;
        try {
            localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layout));
        } catch {
            // игнорируем ошибки localStorage
        }
    }, [layout, isReady]);

    const paneCount = useMemo(() => getAllLeaves(layout.root).length, [layout.root]);

    const activeNoteId = useMemo(() => {
        const activeLeaf = findLeaf(layout.root, layout.activePaneId);
        if (!activeLeaf) return null;
        const activeTab = activeLeaf.tabs.find((t) => t.id === activeLeaf.activeTabId);
        return activeTab?.noteId ?? null;
    }, [layout.root, layout.activePaneId]);

    const focusPane = useCallback((paneId: string) => {
        setLayout((prev) => (prev.activePaneId === paneId ? prev : { ...prev, activePaneId: paneId }));
    }, []);

    const selectTab = useCallback((paneId: string, tabId: string) => {
        setLayout((prev) => {
            const leaf = findLeaf(prev.root, paneId);
            if (!leaf) return prev;

            const prevTab = leaf.tabs.find((t) => t.id === leaf.activeTabId);
            const nextTab = leaf.tabs.find((t) => t.id === tabId);
            if (!nextTab) return prev;

            if (prevTab?.noteId && prevTab.noteId !== nextTab.noteId) {
                onBeforeLeaveNoteRef.current?.(prevTab.noteId);
            }

            const nextRoot = updateLeaf(prev.root, paneId, (current) => ({
                ...current,
                activeTabId: tabId,
            }));

            return { root: nextRoot, activePaneId: paneId };
        });
    }, []);

    const openNoteInPane = useCallback(
        (paneId: string, noteId: string, options?: { newTab?: boolean }) => {
            setLayout((prev) => {
                const leaf = findLeaf(prev.root, paneId);
                if (!leaf) return prev;

                const currentTab = leaf.tabs.find((t) => t.id === leaf.activeTabId) ?? null;

                if (options?.newTab) {
                    const existingTab = leaf.tabs.find((t) => t.noteId === noteId);
                    if (existingTab) {
                        if (currentTab?.noteId && currentTab.noteId !== noteId) {
                            onBeforeLeaveNoteRef.current?.(currentTab.noteId);
                        }
                        return {
                            root: updateLeaf(prev.root, paneId, (c) => ({
                                ...c,
                                activeTabId: existingTab.id,
                            })),
                            activePaneId: paneId,
                        };
                    }

                    if (currentTab && currentTab.noteId === null) {
                        return {
                            root: updateLeaf(prev.root, paneId, (c) => ({
                                ...c,
                                tabs: c.tabs.map((t) =>
                                    t.id === currentTab.id ? { ...t, noteId } : t
                                ),
                            })),
                            activePaneId: paneId,
                        };
                    }

                    if (currentTab?.noteId) {
                        onBeforeLeaveNoteRef.current?.(currentTab.noteId);
                    }

                    const newTab = createTab(noteId);
                    return {
                        root: updateLeaf(prev.root, paneId, (c) => ({
                            ...c,
                            tabs: [...c.tabs, newTab],
                            activeTabId: newTab.id,
                        })),
                        activePaneId: paneId,
                    };
                }

                if (currentTab) {
                    if (currentTab.noteId === noteId) {
                        return prev.activePaneId === paneId ? prev : { ...prev, activePaneId: paneId };
                    }
                    if (currentTab.noteId) {
                        onBeforeLeaveNoteRef.current?.(currentTab.noteId);
                    }
                    return {
                        root: updateLeaf(prev.root, paneId, (c) => ({
                            ...c,
                            tabs: c.tabs.map((t) =>
                                t.id === currentTab.id ? { ...t, noteId } : t
                            ),
                        })),
                        activePaneId: paneId,
                    };
                }

                const newTab = createTab(noteId);
                return {
                    root: updateLeaf(prev.root, paneId, (c) => ({
                        ...c,
                        tabs: [newTab],
                        activeTabId: newTab.id,
                    })),
                    activePaneId: paneId,
                };
            });
        },
        []
    );

    const openNoteInActivePane = useCallback(
        (noteId: string, options?: { newTab?: boolean }) => {
            setLayout((prev) => {
                const targetPaneId = prev.activePaneId;
                const leaf = findLeaf(prev.root, targetPaneId) ?? getAllLeaves(prev.root)[0];
                if (!leaf) return prev;

                const currentTab = leaf.tabs.find((t) => t.id === leaf.activeTabId) ?? null;

                if (options?.newTab) {
                    const existingTab = leaf.tabs.find((t) => t.noteId === noteId);
                    if (existingTab) {
                        if (currentTab?.noteId && currentTab.noteId !== noteId) {
                            onBeforeLeaveNoteRef.current?.(currentTab.noteId);
                        }
                        return {
                            root: updateLeaf(prev.root, leaf.id, (c) => ({
                                ...c,
                                activeTabId: existingTab.id,
                            })),
                            activePaneId: leaf.id,
                        };
                    }

                    if (currentTab && currentTab.noteId === null) {
                        return {
                            root: updateLeaf(prev.root, leaf.id, (c) => ({
                                ...c,
                                tabs: c.tabs.map((t) =>
                                    t.id === currentTab.id ? { ...t, noteId } : t
                                ),
                            })),
                            activePaneId: leaf.id,
                        };
                    }

                    if (currentTab?.noteId) {
                        onBeforeLeaveNoteRef.current?.(currentTab.noteId);
                    }

                    const newTab = createTab(noteId);
                    return {
                        root: updateLeaf(prev.root, leaf.id, (c) => ({
                            ...c,
                            tabs: [...c.tabs, newTab],
                            activeTabId: newTab.id,
                        })),
                        activePaneId: leaf.id,
                    };
                }

                if (currentTab) {
                    if (currentTab.noteId === noteId) return prev;
                    if (currentTab.noteId) {
                        onBeforeLeaveNoteRef.current?.(currentTab.noteId);
                    }
                    return {
                        root: updateLeaf(prev.root, leaf.id, (c) => ({
                            ...c,
                            tabs: c.tabs.map((t) =>
                                t.id === currentTab.id ? { ...t, noteId } : t
                            ),
                        })),
                        activePaneId: leaf.id,
                    };
                }

                const newTab = createTab(noteId);
                return {
                    root: updateLeaf(prev.root, leaf.id, (c) => ({
                        ...c,
                        tabs: [newTab],
                        activeTabId: newTab.id,
                    })),
                    activePaneId: leaf.id,
                };
            });
        },
        []
    );

    const addEmptyTab = useCallback((paneId: string) => {
        setLayout((prev) => {
            const leaf = findLeaf(prev.root, paneId);
            if (!leaf) return prev;

            const currentTab = leaf.tabs.find((t) => t.id === leaf.activeTabId);
            if (currentTab?.noteId) {
                onBeforeLeaveNoteRef.current?.(currentTab.noteId);
            }

            const emptyTab = createTab(null);
            return {
                root: updateLeaf(prev.root, paneId, (c) => ({
                    ...c,
                    tabs: [...c.tabs, emptyTab],
                    activeTabId: emptyTab.id,
                })),
                activePaneId: paneId,
            };
        });
    }, []);

    const closeTab = useCallback((paneId: string, tabId: string) => {
        setLayout((prev) => {
            const leaf = findLeaf(prev.root, paneId);
            if (!leaf) return prev;

            const tabIndex = leaf.tabs.findIndex((t) => t.id === tabId);
            if (tabIndex === -1) return prev;

            const closingTab = leaf.tabs[tabIndex];
            if (closingTab.noteId) {
                onBeforeLeaveNoteRef.current?.(closingTab.noteId);
            }

            const remainingTabs = leaf.tabs.filter((t) => t.id !== tabId);

            if (remainingTabs.length > 0) {
                const nextActiveTabId =
                    leaf.activeTabId === tabId
                        ? remainingTabs[Math.min(tabIndex, remainingTabs.length - 1)].id
                        : leaf.activeTabId;

                return {
                    root: updateLeaf(prev.root, paneId, (c) => ({
                        ...c,
                        tabs: remainingTabs,
                        activeTabId: nextActiveTabId,
                    })),
                    activePaneId: prev.activePaneId,
                };
            }

            const allLeaves = getAllLeaves(prev.root);
            if (allLeaves.length > 1) {
                const nextRoot = removeLeaf(prev.root, paneId);
                if (nextRoot) {
                    const remainingLeaves = getAllLeaves(nextRoot);
                    const nextActivePaneId = remainingLeaves.some((l) => l.id === prev.activePaneId)
                        ? prev.activePaneId
                        : remainingLeaves[0].id;
                    return { root: nextRoot, activePaneId: nextActivePaneId };
                }
            }

            const emptyTab = createTab(null);
            return {
                root: updateLeaf(prev.root, paneId, (c) => ({
                    ...c,
                    tabs: [emptyTab],
                    activeTabId: emptyTab.id,
                })),
                activePaneId: paneId,
            };
        });
    }, []);

    const splitPane = useCallback(
        (
            paneId: string,
            direction: SplitDirection,
            noteId?: string | null,
            placement: SplitPlacement = 'after'
        ) => {
            setLayout((prev) => {
                if (getAllLeaves(prev.root).length >= MAX_PANES) return prev;

                const leaf = findLeaf(prev.root, paneId);
                if (!leaf) return prev;

                const currentTab = leaf.tabs.find((t) => t.id === leaf.activeTabId);
                const targetNoteId = noteId !== undefined ? noteId : (currentTab?.noteId ?? null);

                const { tree, newPaneId } = splitLeaf(
                    prev.root,
                    paneId,
                    direction,
                    targetNoteId,
                    placement
                );
                return { root: tree, activePaneId: newPaneId };
            });
        },
        []
    );

    const openNoteInSplit = useCallback(
        (noteId: string, direction: SplitDirection, placement: SplitPlacement = 'after') => {
            setLayout((prev) => {
                if (getAllLeaves(prev.root).length >= MAX_PANES) return prev;

                const targetPaneId =
                    findLeaf(prev.root, prev.activePaneId)?.id ?? getAllLeaves(prev.root)[0]?.id;
                if (!targetPaneId) return prev;

                const { tree, newPaneId } = splitLeaf(
                    prev.root,
                    targetPaneId,
                    direction,
                    noteId,
                    placement
                );
                return { root: tree, activePaneId: newPaneId };
            });
        },
        []
    );

    const closePane = useCallback((paneId: string) => {
        setLayout((prev) => {
            const allLeaves = getAllLeaves(prev.root);
            if (allLeaves.length <= 1) return prev;

            const leaf = findLeaf(prev.root, paneId);
            leaf?.tabs.forEach((t) => {
                if (t.noteId) onBeforeLeaveNoteRef.current?.(t.noteId);
            });

            const nextRoot = removeLeaf(prev.root, paneId);
            if (!nextRoot) return prev;

            const remainingLeaves = getAllLeaves(nextRoot);
            const nextActivePaneId = remainingLeaves.some((l) => l.id === prev.activePaneId)
                ? prev.activePaneId
                : remainingLeaves[0].id;

            return { root: nextRoot, activePaneId: nextActivePaneId };
        });
    }, []);

    const resizeSplit = useCallback(
        (splitId: string, ratio: number, minRatio?: number, maxRatio?: number) => {
            setLayout((prev) => ({
                ...prev,
                root: updateSplitRatio(prev.root, splitId, ratio, minRatio, maxRatio),
            }));
        },
        []
    );

    return {
        root: layout.root,
        activePaneId: layout.activePaneId,
        activeNoteId,
        paneCount,
        isReady,
        focusPane,
        selectTab,
        openNoteInPane,
        openNoteInActivePane,
        openNoteInSplit,
        addEmptyTab,
        closeTab,
        splitPane,
        closePane,
        resizeSplit,
    };
}