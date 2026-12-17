export type SplitDirection = 'row' | 'column';
export type SplitPlacement = 'before' | 'after';

export const MAX_PANES = 6;
export const MIN_PANE_WIDTH = 280;
export const MIN_PANE_HEIGHT = 220;

export interface PaneTab {
    id: string;
    noteId: string | null;
}

export interface LeafNode {
    type: 'leaf';
    id: string;
    tabs: PaneTab[];
    activeTabId: string | null;
}

export interface SplitNode {
    type: 'split';
    id: string;
    direction: SplitDirection;
    ratio: number;
    first: LayoutNode;
    second: LayoutNode;
}

export type LayoutNode = LeafNode | SplitNode;

export function createLayoutId(prefix: string): string {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createTab(noteId: string | null = null): PaneTab {
    return {
        id: createLayoutId('tab'),
        noteId,
    };
}

export function createLeaf(noteId: string | null = null): LeafNode {
    const initialTab = createTab(noteId);
    return {
        type: 'leaf',
        id: createLayoutId('pane'),
        tabs: [initialTab],
        activeTabId: initialTab.id,
    };
}

export function getAllLeaves(node: LayoutNode): LeafNode[] {
    if (node.type === 'leaf') return [node];
    return [...getAllLeaves(node.first), ...getAllLeaves(node.second)];
}

export function getMinSize(node: LayoutNode, direction: SplitDirection): number {
    if (node.type === 'leaf') {
        return direction === 'row' ? MIN_PANE_WIDTH : MIN_PANE_HEIGHT;
    }

    const firstMin = getMinSize(node.first, direction);
    const secondMin = getMinSize(node.second, direction);

    return node.direction === direction
        ? firstMin + secondMin
        : Math.max(firstMin, secondMin);
}

export function findLeaf(node: LayoutNode, paneId: string): LeafNode | null {
    if (node.type === 'leaf') {
        return node.id === paneId ? node : null;
    }
    return findLeaf(node.first, paneId) || findLeaf(node.second, paneId);
}

export function updateLeaf(
    node: LayoutNode,
    paneId: string,
    updater: (leaf: LeafNode) => LeafNode
): LayoutNode {
    if (node.type === 'leaf') {
        return node.id === paneId ? updater(node) : node;
    }

    const nextFirst = updateLeaf(node.first, paneId, updater);
    const nextSecond = updateLeaf(node.second, paneId, updater);

    if (nextFirst === node.first && nextSecond === node.second) {
        return node;
    }

    return { ...node, first: nextFirst, second: nextSecond };
}

export function splitLeaf(
    node: LayoutNode,
    paneId: string,
    direction: SplitDirection,
    initialNoteId: string | null,
    placement: SplitPlacement = 'after'
): { tree: LayoutNode; newPaneId: string } {
    const newLeaf = createLeaf(initialNoteId);

    const replace = (current: LayoutNode): LayoutNode => {
        if (current.type === 'leaf') {
            if (current.id !== paneId) return current;
            return {
                type: 'split',
                id: createLayoutId('split'),
                direction,
                ratio: 0.5,
                first: placement === 'before' ? newLeaf : current,
                second: placement === 'before' ? current : newLeaf,
            };
        }

        const nextFirst = replace(current.first);
        const nextSecond = replace(current.second);
        if (nextFirst === current.first && nextSecond === current.second) {
            return current;
        }
        return { ...current, first: nextFirst, second: nextSecond };
    };

    return {
        tree: replace(node),
        newPaneId: newLeaf.id,
    };
}

export function removeLeaf(node: LayoutNode, paneId: string): LayoutNode | null {
    if (node.type === 'leaf') {
        return node.id === paneId ? null : node;
    }

    const nextFirst = removeLeaf(node.first, paneId);
    const nextSecond = removeLeaf(node.second, paneId);

    if (!nextFirst && !nextSecond) return null;
    if (!nextFirst) return nextSecond;
    if (!nextSecond) return nextFirst;

    if (nextFirst === node.first && nextSecond === node.second) {
        return node;
    }

    return { ...node, first: nextFirst, second: nextSecond };
}

export function updateSplitRatio(
    node: LayoutNode,
    splitId: string,
    ratio: number,
    minRatio: number = 0.15,
    maxRatio: number = 0.85
): LayoutNode {
    if (node.type === 'leaf') return node;

    const safeMin = Math.min(0.85, Math.max(0.1, minRatio));
    const safeMax = Math.max(safeMin, Math.min(0.9, maxRatio));
    const clamped = Math.min(safeMax, Math.max(safeMin, ratio));

    if (node.id === splitId) {
        return { ...node, ratio: clamped };
    }

    const nextFirst = updateSplitRatio(node.first, splitId, ratio, minRatio, maxRatio);
    const nextSecond = updateSplitRatio(node.second, splitId, ratio, minRatio, maxRatio);

    if (nextFirst === node.first && nextSecond === node.second) {
        return node;
    }

    return { ...node, first: nextFirst, second: nextSecond };
}

export function reconcileLayoutWithNotes(
    node: LayoutNode,
    validNoteIds: Set<string>
): LayoutNode | null {
    if (node.type === 'leaf') {
        const validTabs = node.tabs.filter(
            (tab) => tab.noteId === null || validNoteIds.has(tab.noteId)
        );

        if (validTabs.length === 0) {
            return null;
        }

        const nextActiveTabId = validTabs.some((t) => t.id === node.activeTabId)
            ? node.activeTabId
            : validTabs[0].id;

        if (validTabs.length === node.tabs.length && nextActiveTabId === node.activeTabId) {
            return node;
        }

        return {
            ...node,
            tabs: validTabs,
            activeTabId: nextActiveTabId,
        };
    }

    const nextFirst = reconcileLayoutWithNotes(node.first, validNoteIds);
    const nextSecond = reconcileLayoutWithNotes(node.second, validNoteIds);

    if (!nextFirst && !nextSecond) return null;
    if (!nextFirst) return nextSecond;
    if (!nextSecond) return nextFirst;

    if (nextFirst === node.first && nextSecond === node.second) {
        return node;
    }

    return { ...node, first: nextFirst, second: nextSecond };
}

export function isValidLayoutNode(value: unknown): value is LayoutNode {
    if (!value || typeof value !== 'object') return false;
    const obj = value as Record<string, unknown>;

    if (obj.type === 'leaf') {
        return (
            typeof obj.id === 'string' &&
            Array.isArray(obj.tabs) &&
            obj.tabs.every(
                (t) =>
                    t &&
                    typeof t === 'object' &&
                    typeof (t as Record<string, unknown>).id === 'string' &&
                    ((t as Record<string, unknown>).noteId === null ||
                        typeof (t as Record<string, unknown>).noteId === 'string')
            ) &&
            (obj.activeTabId === null || typeof obj.activeTabId === 'string')
        );
    }

    if (obj.type === 'split') {
        return (
            typeof obj.id === 'string' &&
            (obj.direction === 'row' || obj.direction === 'column') &&
            typeof obj.ratio === 'number' &&
            !Number.isNaN(obj.ratio) &&
            isValidLayoutNode(obj.first) &&
            isValidLayoutNode(obj.second)
        );
    }

    return false;
}