import type { Folder, Note, Project } from '../types';
import type { NoteLinkDto } from '../api/commands';
import type {
    GraphData,
    GraphEdge,
    GraphNode,
    GraphPathResult,
    GraphPositionsMap,
    GraphSettings,
    LinkOrigin,
    NoteConnections,
    NoteLinkEntry,
} from '../types/graph';

const FOLDER_NODE_PREFIX = 'folder:';

const FOLDER_PALETTE = [
    '#60a5fa',
    '#a78bfa',
    '#34d399',
    '#fbbf24',
    '#f472b6',
    '#38bdf8',
    '#fb923c',
    '#2dd4bf',
    '#c084fc',
    '#a3e635',
] as const;

const PROJECT_PALETTE = [
    '#60a5fa',
    '#c084fc',
    '#34d399',
    '#fbbf24',
    '#f472b6',
    '#22d3ee',
    '#fb923c',
    '#818cf8',
] as const;

const ROOT_NODE_COLOR = '#94a3b8';

export function makeFolderNodeId(folderId: string): string {
    return `${FOLDER_NODE_PREFIX}${folderId}`;
}

export function isFolderNodeId(nodeId: string): boolean {
    return nodeId.startsWith(FOLDER_NODE_PREFIX);
}

export function extractFolderIdFromNodeId(nodeId: string): string | null {
    return isFolderNodeId(nodeId) ? nodeId.slice(FOLDER_NODE_PREFIX.length) : null;
}

export function normalizeNoteTitle(raw: string): string {
    const withoutAlias = raw.split('|')[0] ?? raw;
    const withoutHeading = withoutAlias.split('#')[0] ?? withoutAlias;
    return withoutHeading.trim().toLowerCase();
}

export function getFolderColor(folderId: string | null): string {
    if (!folderId) return ROOT_NODE_COLOR;
    let hash = 0;
    for (let i = 0; i < folderId.length; i++) {
        hash = (hash * 31 + folderId.charCodeAt(i)) | 0;
    }
    const index = Math.abs(hash) % FOLDER_PALETTE.length;
    return FOLDER_PALETTE[index];
}

export function getProjectColor(projectId: string | null): string {
    if (!projectId) return '#818cf8';
    let hash = 0;
    for (let i = 0; i < projectId.length; i++) {
        hash = (hash * 37 + projectId.charCodeAt(i)) | 0;
    }
    const index = Math.abs(hash) % PROJECT_PALETTE.length;
    return PROJECT_PALETTE[index];
}

export function getRootFolderId(
    folderId: string | null,
    folderById: Map<string, Folder>
): string | null {
    if (!folderId) return null;
    let cursor: string | null = folderId;
    let root = folderId;
    const guard = new Set<string>();

    while (cursor && !guard.has(cursor)) {
        guard.add(cursor);
        root = cursor;
        const parentId = folderById.get(cursor)?.parentId ?? null;
        if (!parentId || !folderById.has(parentId)) break;
        cursor = parentId;
    }
    return root;
}

export function getFolderDepth(
    folderId: string | null,
    folderById: Map<string, Folder>
): number {
    if (!folderId) return 0;
    let depth = 0;
    let cursor = folderById.get(folderId)?.parentId ?? null;
    const guard = new Set<string>([folderId]);

    while (cursor && !guard.has(cursor) && folderById.has(cursor)) {
        guard.add(cursor);
        depth++;
        cursor = folderById.get(cursor)?.parentId ?? null;
    }
    return depth;
}

export function getFolderDescendantIds(folders: Folder[], rootFolderId: string): Set<string> {
    const result = new Set<string>([rootFolderId]);
    let added = true;

    while (added) {
        added = false;
        for (const folder of folders) {
            if (folder.parentId && result.has(folder.parentId) && !result.has(folder.id)) {
                result.add(folder.id);
                added = true;
            }
        }
    }

    return result;
}

function mergeOrigin(prev: LinkOrigin | undefined, next: 'manual' | 'wikilink'): LinkOrigin {
    if (!prev) return next;
    if (prev === next) return prev;
    return 'both';
}

export function extractWikiLinkTargets(content: string, notes: Note[]): string[] {
    if (!content) return [];

    const titleToId = new Map<string, string>();
    for (const note of notes) {
        const key = note.title.trim().toLowerCase();
        if (key && !titleToId.has(key)) {
            titleToId.set(key, note.id);
        }
    }

    const targets = new Set<string>();
    const matches = content.matchAll(/\[\[([^\]]+)\]\]/g);

    for (const match of matches) {
        const rawTarget = match[1];
        if (!rawTarget) continue;
        const normalized = normalizeNoteTitle(rawTarget);
        const targetId = titleToId.get(normalized);
        if (targetId) {
            targets.add(targetId);
        }
    }

    return Array.from(targets);
}

export function getNoteConnections(
    noteId: string | null,
    notes: Note[],
    manualLinks: NoteLinkDto[],
    getNoteContent?: (id: string) => string
): NoteConnections {
    if (!noteId) {
        return { outgoing: [], incoming: [] };
    }

    const noteById = new Map(notes.map((n) => [n.id, n]));
    const activeNote = noteById.get(noteId);
    if (!activeNote) {
        return { outgoing: [], incoming: [] };
    }

    const outgoingMap = new Map<string, NoteLinkEntry>();
    const incomingMap = new Map<string, NoteLinkEntry>();

    for (const link of manualLinks) {
        if (link.sourceNoteId === link.targetNoteId) continue;

        if (link.sourceNoteId === noteId && noteById.has(link.targetNoteId)) {
            const prev = outgoingMap.get(link.targetNoteId);
            outgoingMap.set(link.targetNoteId, {
                noteId: link.targetNoteId,
                origin: mergeOrigin(prev?.origin, 'manual'),
                label: link.label ?? prev?.label ?? null,
            });
        }

        if (link.targetNoteId === noteId && noteById.has(link.sourceNoteId)) {
            const prev = incomingMap.get(link.sourceNoteId);
            incomingMap.set(link.sourceNoteId, {
                noteId: link.sourceNoteId,
                origin: mergeOrigin(prev?.origin, 'manual'),
                label: link.label ?? prev?.label ?? null,
            });
        }
    }

    const activeContent = getNoteContent ? getNoteContent(noteId) : activeNote.content;
    for (const targetId of extractWikiLinkTargets(activeContent, notes)) {
        if (targetId === noteId || !noteById.has(targetId)) continue;
        const prev = outgoingMap.get(targetId);
        outgoingMap.set(targetId, {
            noteId: targetId,
            origin: mergeOrigin(prev?.origin, 'wikilink'),
            label: prev?.label ?? null,
        });
    }

    for (const other of notes) {
        if (other.id === noteId) continue;
        const otherContent = getNoteContent ? getNoteContent(other.id) : other.content;
        const targets = extractWikiLinkTargets(otherContent, notes);
        if (targets.includes(noteId)) {
            const prev = incomingMap.get(other.id);
            incomingMap.set(other.id, {
                noteId: other.id,
                origin: mergeOrigin(prev?.origin, 'wikilink'),
                label: prev?.label ?? null,
            });
        }
    }

    const sortByTitle = (a: NoteLinkEntry, b: NoteLinkEntry) => {
        const titleA = noteById.get(a.noteId)?.title ?? '';
        const titleB = noteById.get(b.noteId)?.title ?? '';
        return titleA.localeCompare(titleB, 'ru');
    };

    return {
        outgoing: Array.from(outgoingMap.values()).sort(sortByTitle),
        incoming: Array.from(incomingMap.values()).sort(sortByTitle),
    };
}

export function findShortestPath(
    startNodeId: string,
    endNodeId: string,
    edges: GraphEdge[]
): GraphPathResult | null {
    if (!startNodeId || !endNodeId) return null;
    if (startNodeId === endNodeId) {
        return { nodeIds: [startNodeId], edgeIds: [], distance: 0 };
    }

    const adjacency = new Map<string, Array<{ neighbor: string; edgeId: string }>>();
    for (const edge of edges) {
        if (edge.kind !== 'note-link') continue;
        if (!adjacency.has(edge.source)) adjacency.set(edge.source, []);
        if (!adjacency.has(edge.target)) adjacency.set(edge.target, []);
        adjacency.get(edge.source)!.push({ neighbor: edge.target, edgeId: edge.id });
        adjacency.get(edge.target)!.push({ neighbor: edge.source, edgeId: edge.id });
    }

    const visited = new Set<string>([startNodeId]);
    const parent = new Map<string, { prevNode: string; edgeId: string }>();
    const queue: string[] = [startNodeId];

    let found = false;
    while (queue.length > 0 && !found) {
        const current = queue.shift()!;
        const neighbors = adjacency.get(current);
        if (!neighbors) continue;

        for (const item of neighbors) {
            if (visited.has(item.neighbor)) continue;
            visited.add(item.neighbor);
            parent.set(item.neighbor, { prevNode: current, edgeId: item.edgeId });
            if (item.neighbor === endNodeId) {
                found = true;
                break;
            }
            queue.push(item.neighbor);
        }
    }

    if (!found) return null;

    const nodeIds: string[] = [];
    const edgeIds: string[] = [];
    let cursor: string | undefined = endNodeId;

    while (cursor) {
        nodeIds.push(cursor);
        const step = parent.get(cursor);
        if (!step) break;
        edgeIds.push(step.edgeId);
        cursor = step.prevNode;
    }

    nodeIds.reverse();
    edgeIds.reverse();

    return {
        nodeIds,
        edgeIds,
        distance: edgeIds.length,
    };
}

interface BuildGraphOptions {
    notes: Note[];
    folders?: Folder[];
    projects?: Project[];
    manualLinks: NoteLinkDto[];
    settings: GraphSettings;
    activeNoteId: string | null;
    collapsedFolderIds?: Set<string>;
    pinnedNodeIds?: Set<string>;
    getNoteContent?: (id: string) => string;
    existingPositions?: GraphPositionsMap;
}

function collectLocalNeighborhood(
    startId: string,
    edges: GraphEdge[],
    maxDepth: number
): Set<string> {
    const adjacency = new Map<string, Set<string>>();
    for (const edge of edges) {
        if (!adjacency.has(edge.source)) adjacency.set(edge.source, new Set());
        if (!adjacency.has(edge.target)) adjacency.set(edge.target, new Set());
        adjacency.get(edge.source)!.add(edge.target);
        adjacency.get(edge.target)!.add(edge.source);
    }

    const visited = new Set<string>([startId]);
    let frontier: string[] = [startId];

    for (let depth = 0; depth < maxDepth && frontier.length > 0; depth++) {
        const nextFrontier: string[] = [];
        for (const current of frontier) {
            const neighbors = adjacency.get(current);
            if (!neighbors) continue;
            for (const neighbor of neighbors) {
                if (!visited.has(neighbor)) {
                    visited.add(neighbor);
                    nextFrontier.push(neighbor);
                }
            }
        }
        frontier = nextFrontier;
    }

    return visited;
}

function getTopmostCollapsedFolderId(
    folderId: string | null,
    folderById: Map<string, Folder>,
    collapsedFolderIds?: Set<string>
): string | null {
    if (!folderId || !collapsedFolderIds || collapsedFolderIds.size === 0) {
        return null;
    }

    let cursor: string | null = folderId;
    let topmost: string | null = null;
    const guard = new Set<string>();

    while (cursor && !guard.has(cursor)) {
        guard.add(cursor);
        if (collapsedFolderIds.has(cursor)) {
            topmost = cursor;
        }
        cursor = folderById.get(cursor)?.parentId ?? null;
    }

    return topmost;
}

export function buildGraphData({
                                   notes,
                                   folders = [],
                                   projects = [],
                                   manualLinks,
                                   settings,
                                   activeNoteId,
                                   collapsedFolderIds,
                                   pinnedNodeIds,
                                   getNoteContent,
                                   existingPositions,
                               }: BuildGraphOptions): GraphData {
    const noteById = new Map(notes.map((n) => [n.id, n]));
    const folderById = new Map(folders.map((f) => [f.id, f]));
    const projectById = new Map(projects.map((p) => [p.id, p]));

    const directedMap = new Map<
        string,
        {
            source: string;
            target: string;
            origin: LinkOrigin;
            label: string | null;
            projectId?: string;
            manualSourceNoteId?: string;
            manualTargetNoteId?: string;
        }
    >();

    const upsertDirected = (
        source: string,
        target: string,
        origin: 'manual' | 'wikilink',
        label: string | null = null,
        projectId?: string
    ) => {
        if (source === target) return;
        if (!noteById.has(source) || !noteById.has(target)) return;

        const key = `${source}->${target}`;
        const prev = directedMap.get(key);
        if (!prev) {
            directedMap.set(key, {
                source,
                target,
                origin,
                label,
                projectId: origin === 'manual' ? projectId : undefined,
                manualSourceNoteId: origin === 'manual' ? source : undefined,
                manualTargetNoteId: origin === 'manual' ? target : undefined,
            });
            return;
        }
        directedMap.set(key, {
            source,
            target,
            origin: mergeOrigin(prev.origin, origin),
            label: prev.label ?? label,
            projectId: prev.projectId ?? (origin === 'manual' ? projectId : undefined),
            manualSourceNoteId: prev.manualSourceNoteId ?? (origin === 'manual' ? source : undefined),
            manualTargetNoteId: prev.manualTargetNoteId ?? (origin === 'manual' ? target : undefined),
        });
    };

    if (settings.showManualLinks) {
        for (const link of manualLinks) {
            upsertDirected(
                link.sourceNoteId,
                link.targetNoteId,
                'manual',
                link.label,
                link.projectId
            );
        }
    }

    if (settings.showWikiLinks) {
        for (const note of notes) {
            const content = getNoteContent ? getNoteContent(note.id) : note.content;
            for (const targetId of extractWikiLinkTargets(content, notes)) {
                upsertDirected(note.id, targetId, 'wikilink');
            }
        }
    }

    const incomingCount = new Map<string, number>();
    const outgoingCount = new Map<string, number>();

    for (const dir of directedMap.values()) {
        outgoingCount.set(dir.source, (outgoingCount.get(dir.source) ?? 0) + 1);
        incomingCount.set(dir.target, (incomingCount.get(dir.target) ?? 0) + 1);
    }

    const edgeMap = new Map<string, GraphEdge>();
    for (const dir of directedMap.values()) {
        const pairKey =
            dir.source < dir.target
                ? `${dir.source}::${dir.target}`
                : `${dir.target}::${dir.source}`;
        const prev = edgeMap.get(pairKey);

        if (!prev) {
            edgeMap.set(pairKey, {
                id: pairKey,
                kind: 'note-link',
                source: dir.source,
                target: dir.target,
                origin: dir.origin,
                isBidirectional: false,
                label: dir.label,
                projectId: dir.projectId,
                manualSourceNoteId: dir.manualSourceNoteId,
                manualTargetNoteId: dir.manualTargetNoteId,
            });
            continue;
        }

        const nextOrigin: LinkOrigin = prev.origin === dir.origin ? prev.origin : 'both';
        edgeMap.set(pairKey, {
            ...prev,
            origin: nextOrigin,
            isBidirectional: true,
            label: prev.label ?? dir.label,
            projectId: prev.projectId ?? dir.projectId,
            manualSourceNoteId: prev.manualSourceNoteId ?? (origin === 'manual' ? dir.source : undefined),
            manualTargetNoteId: prev.manualTargetNoteId ?? (origin === 'manual' ? dir.target : undefined),
        });
    }

    const allNoteEdges = Array.from(edgeMap.values());
    const noteDegreeCount = new Map<string, number>();
    for (const edge of allNoteEdges) {
        noteDegreeCount.set(edge.source, (noteDegreeCount.get(edge.source) ?? 0) + 1);
        noteDegreeCount.set(edge.target, (noteDegreeCount.get(edge.target) ?? 0) + 1);
    }

    let filteredNotes = notes;
    if (settings.scope === 'local' && activeNoteId && noteById.has(activeNoteId)) {
        const localIds = collectLocalNeighborhood(
            activeNoteId,
            allNoteEdges,
            Math.max(1, settings.localDepth)
        );
        filteredNotes = notes.filter((n) => localIds.has(n.id));
    } else if (!settings.showOrphans) {
        filteredNotes = notes.filter((n) => (noteDegreeCount.get(n.id) ?? 0) > 0);
    }

    const activeFolderMode = settings.showFolderNodes && folders.length > 0;
    const collapsedChildCounts = new Map<string, number>();
    const rerouteNoteToNode = new Map<string, string>();
    const visibleNotes: Note[] = [];

    for (const note of filteredNotes) {
        if (activeFolderMode) {
            const collapsedAncestor = getTopmostCollapsedFolderId(
                note.folderId,
                folderById,
                collapsedFolderIds
            );
            if (collapsedAncestor) {
                collapsedChildCounts.set(
                    collapsedAncestor,
                    (collapsedChildCounts.get(collapsedAncestor) ?? 0) + 1
                );
                rerouteNoteToNode.set(note.id, makeFolderNodeId(collapsedAncestor));
                continue;
            }
        }
        visibleNotes.push(note);
        rerouteNoteToNode.set(note.id, note.id);
    }

    const visibleNoteIds = new Set(visibleNotes.map((n) => n.id));

    const visibleFolders: Folder[] = [];
    const folderNoteCounts = new Map<string, number>();

    if (activeFolderMode) {
        for (const note of filteredNotes) {
            if (!note.folderId) continue;
            folderNoteCounts.set(note.folderId, (folderNoteCounts.get(note.folderId) ?? 0) + 1);
        }

        const neededFolderIds = new Set<string>();
        if (settings.scope === 'local') {
            for (const note of visibleNotes) {
                let cursor = note.folderId;
                const guard = new Set<string>();
                while (cursor && !guard.has(cursor) && folderById.has(cursor)) {
                    guard.add(cursor);
                    neededFolderIds.add(cursor);
                    cursor = folderById.get(cursor)?.parentId ?? null;
                }
            }
        } else {
            for (const folder of folders) {
                const collapsedParent = getTopmostCollapsedFolderId(
                    folder.parentId,
                    folderById,
                    collapsedFolderIds
                );
                if (collapsedParent) continue;

                const hasNotesOrCollapsed =
                    (folderNoteCounts.get(folder.id) ?? 0) > 0 ||
                    (collapsedChildCounts.get(folder.id) ?? 0) > 0 ||
                    settings.showOrphans;
                if (hasNotesOrCollapsed) {
                    neededFolderIds.add(folder.id);
                }
            }
        }

        for (const folder of folders) {
            if (neededFolderIds.has(folder.id)) {
                visibleFolders.push(folder);
            }
        }
    }

    const visibleFolderNodeIds = new Set(visibleFolders.map((f) => makeFolderNodeId(f.id)));
    const allVisibleNodeIds = new Set<string>([...visibleNoteIds, ...visibleFolderNodeIds]);

    const finalEdgeMap = new Map<string, GraphEdge>();

    for (const edge of allNoteEdges) {
        const mappedSource = rerouteNoteToNode.get(edge.source);
        const mappedTarget = rerouteNoteToNode.get(edge.target);
        if (!mappedSource || !mappedTarget || mappedSource === mappedTarget) continue;
        if (!allVisibleNodeIds.has(mappedSource) || !allVisibleNodeIds.has(mappedTarget)) continue;

        const key =
            mappedSource < mappedTarget
                ? `${mappedSource}::${mappedTarget}`
                : `${mappedTarget}::${mappedSource}`;
        const prev = finalEdgeMap.get(key);

        if (!prev) {
            finalEdgeMap.set(key, {
                ...edge,
                id: key,
                source: mappedSource,
                target: mappedTarget,
            });
        } else {
            finalEdgeMap.set(key, {
                ...prev,
                origin: prev.origin === edge.origin ? prev.origin : 'both',
                isBidirectional: prev.isBidirectional || edge.isBidirectional,
                label: prev.label ?? edge.label,
            });
        }
    }

    if (activeFolderMode) {
        for (const folder of visibleFolders) {
            if (folder.parentId) {
                const parentNodeId = makeFolderNodeId(folder.parentId);
                const childNodeId = makeFolderNodeId(folder.id);
                if (visibleFolderNodeIds.has(parentNodeId)) {
                    const id = `hier::${parentNodeId}->${childNodeId}`;
                    finalEdgeMap.set(id, {
                        id,
                        kind: 'hierarchy',
                        source: parentNodeId,
                        target: childNodeId,
                        origin: 'manual',
                        isBidirectional: false,
                    });
                }
            }
        }

        for (const note of visibleNotes) {
            if (!note.folderId) continue;
            const folderNodeId = makeFolderNodeId(note.folderId);
            if (!visibleFolderNodeIds.has(folderNodeId)) continue;
            const id = `hier::${folderNodeId}->${note.id}`;
            finalEdgeMap.set(id, {
                id,
                kind: 'hierarchy',
                source: folderNodeId,
                target: note.id,
                origin: 'manual',
                isBidirectional: false,
            });
        }
    }

    const edges = Array.from(finalEdgeMap.values());

    const distinctProjectIds = Array.from(
        new Set<string>([
            ...visibleFolders.map((f) => f.projectId),
            ...visibleNotes.map((n) => n.projectId),
        ])
    );
    const projectCenters = new Map<string, { x: number; y: number }>();
    if (distinctProjectIds.length > 1) {
        const cols = Math.ceil(Math.sqrt(distinctProjectIds.length));
        const rows = Math.ceil(distinctProjectIds.length / cols);
        const cellSpacingX = 520;
        const cellSpacingY = 460;
        distinctProjectIds.forEach((pid, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            projectCenters.set(pid, {
                x: (col - (cols - 1) / 2) * cellSpacingX,
                y: (row - (rows - 1) / 2) * cellSpacingY,
            });
        });
    } else if (distinctProjectIds.length === 1) {
        projectCenters.set(distinctProjectIds[0], { x: 0, y: 0 });
    }

    const totalNodesCount = Math.max(visibleNotes.length + visibleFolders.length, 1);
    const baseRadius =
        distinctProjectIds.length > 1 ? 95 : Math.max(130, Math.sqrt(totalNodesCount) * 62);

    const nodes: GraphNode[] = [];
    let nodeIndex = 0;

    for (const folder of visibleFolders) {
        const nodeId = makeFolderNodeId(folder.id);
        const saved = existingPositions?.get(nodeId);
        const angle = (2 * Math.PI * nodeIndex++) / totalNodesCount;
        const center = projectCenters.get(folder.projectId) ?? { x: 0, y: 0 };

        const isCollapsed = Boolean(collapsedFolderIds?.has(folder.id));
        const directCount = folderNoteCounts.get(folder.id) ?? 0;
        const collapsedCount = collapsedChildCounts.get(folder.id) ?? 0;
        const rootFolderId = getRootFolderId(folder.id, folderById) ?? folder.id;
        const depth = getFolderDepth(folder.id, folderById);

        const color = settings.colorByFolder ? getFolderColor(rootFolderId) : '#94a3b8';

        nodes.push({
            id: nodeId,
            kind: 'folder',
            entityId: folder.id,
            projectId: folder.projectId,
            projectName: projectById.get(folder.projectId)?.title,
            title: folder.title,
            folderId: folder.id,
            parentFolderId: folder.parentId,
            rootFolderId,
            folderName: folder.title,
            depth,
            color,
            degree: directCount + collapsedCount,
            incomingCount: 0,
            outgoingCount: directCount + collapsedCount,
            childCount: isCollapsed ? collapsedCount : directCount,
            isCollapsed,
            isPinned: Boolean(pinnedNodeIds?.has(nodeId)),
            x: saved?.x ?? center.x + Math.cos(angle) * (baseRadius * 0.65),
            y: saved?.y ?? center.y + Math.sin(angle) * (baseRadius * 0.65),
            vx: saved?.vx ?? 0,
            vy: saved?.vy ?? 0,
        });
    }

    for (const note of visibleNotes) {
        const saved = existingPositions?.get(note.id);
        const angle = (2 * Math.PI * nodeIndex++) / totalNodesCount;
        const center = projectCenters.get(note.projectId) ?? { x: 0, y: 0 };

        const folderId = note.folderId ?? null;
        const rootFolderId = getRootFolderId(folderId, folderById);
        const color = settings.colorByFolder
            ? folderId
                ? getFolderColor(rootFolderId)
                : getProjectColor(note.projectId)
            : '#cbd5e1';

        nodes.push({
            id: note.id,
            kind: 'note',
            entityId: note.id,
            projectId: note.projectId,
            projectName: projectById.get(note.projectId)?.title,
            title: note.title,
            folderId,
            rootFolderId,
            folderName: note.folder,
            depth: folderId ? getFolderDepth(folderId, folderById) + 1 : 0,
            color,
            degree: noteDegreeCount.get(note.id) ?? 0,
            incomingCount: incomingCount.get(note.id) ?? 0,
            outgoingCount: outgoingCount.get(note.id) ?? 0,
            childCount: 0,
            isPinned: Boolean(pinnedNodeIds?.has(note.id)),
            x: saved?.x ?? center.x + Math.cos(angle) * baseRadius,
            y: saved?.y ?? center.y + Math.sin(angle) * baseRadius,
            vx: saved?.vx ?? 0,
            vy: saved?.vy ?? 0,
        });
    }

    return { nodes, edges };
}