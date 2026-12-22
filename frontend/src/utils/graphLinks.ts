import type { Note } from '../types';
import type { NoteLinkDto } from '../api/commands';
import type {
    GraphData,
    GraphEdge,
    GraphNode,
    GraphNodePosition,
    GraphSettings,
    LinkOrigin,
    NoteConnections,
    NoteLinkEntry,
} from '../types/graph';

const FOLDER_PALETTE = [
    '#60a5fa', // blue
    '#a78bfa', // violet
    '#34d399', // emerald
    '#fbbf24', // amber
    '#f472b6', // pink
    '#38bdf8', // sky
    '#fb923c', // orange
    '#2dd4bf', // teal
    '#c084fc', // purple
    '#a3e635', // lime
] as const;

const ROOT_NODE_COLOR = '#94a3b8';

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

interface BuildGraphOptions {
    notes: Note[];
    manualLinks: NoteLinkDto[];
    settings: GraphSettings;
    activeNoteId: string | null;
    getNoteContent?: (id: string) => string;
    existingPositions?: Map<string, GraphNodePosition>;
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

export function buildGraphData({
                                   notes,
                                   manualLinks,
                                   settings,
                                   activeNoteId,
                                   getNoteContent,
                                   existingPositions,
                               }: BuildGraphOptions): GraphData {
    const noteById = new Map(notes.map((n) => [n.id, n]));

    // Сначала собираем направленные рёбра, чтобы точно знать входящие/исходящие и двусторонние связи
    const directedMap = new Map<
        string,
        { source: string; target: string; origin: LinkOrigin; label: string | null }
    >();

    const upsertDirected = (
        source: string,
        target: string,
        origin: 'manual' | 'wikilink',
        label: string | null = null
    ) => {
        if (source === target) return;
        if (!noteById.has(source) || !noteById.has(target)) return;

        const key = `${source}->${target}`;
        const prev = directedMap.get(key);
        if (!prev) {
            directedMap.set(key, { source, target, origin, label });
            return;
        }
        directedMap.set(key, {
            source,
            target,
            origin: mergeOrigin(prev.origin, origin),
            label: prev.label ?? label,
        });
    };

    if (settings.showManualLinks) {
        for (const link of manualLinks) {
            upsertDirected(link.sourceNoteId, link.targetNoteId, 'manual', link.label);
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

    // Сворачиваем пары A->B и B->A в одно ребро с флагом isBidirectional, чтобы линии не накладывались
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
                source: dir.source,
                target: dir.target,
                origin: dir.origin,
                isBidirectional: false,
                label: dir.label,
            });
            continue;
        }

        const nextOrigin: LinkOrigin =
            prev.origin === dir.origin ? prev.origin : 'both';

        edgeMap.set(pairKey, {
            ...prev,
            origin: nextOrigin,
            isBidirectional: true,
            label: prev.label ?? dir.label,
        });
    }

    const allEdges = Array.from(edgeMap.values());
    const degreeCount = new Map<string, number>();
    for (const edge of allEdges) {
        degreeCount.set(edge.source, (degreeCount.get(edge.source) ?? 0) + 1);
        degreeCount.set(edge.target, (degreeCount.get(edge.target) ?? 0) + 1);
    }

    let filteredNotes = notes;

    if (settings.scope === 'local' && activeNoteId && noteById.has(activeNoteId)) {
        const localIds = collectLocalNeighborhood(
            activeNoteId,
            allEdges,
            Math.max(1, settings.localDepth)
        );
        filteredNotes = notes.filter((n) => localIds.has(n.id));
    } else if (!settings.showOrphans) {
        filteredNotes = notes.filter((n) => (degreeCount.get(n.id) ?? 0) > 0);
    }

    const visibleIds = new Set(filteredNotes.map((n) => n.id));
    const edges = allEdges.filter(
        (e) => visibleIds.has(e.source) && visibleIds.has(e.target)
    );

    const total = Math.max(filteredNotes.length, 1);
    const radius = Math.max(130, Math.sqrt(total) * 62);

    const nodes: GraphNode[] = filteredNotes.map((note, idx) => {
        const saved = existingPositions?.get(note.id);
        const angle = (2 * Math.PI * idx) / total;
        const folderId = note.folderId ?? null;

        return {
            id: note.id,
            title: note.title,
            folderId,
            folderName: note.folder,
            color: settings.colorByFolder ? getFolderColor(folderId) : '#cbd5e1',
            degree: degreeCount.get(note.id) ?? 0,
            incomingCount: incomingCount.get(note.id) ?? 0,
            outgoingCount: outgoingCount.get(note.id) ?? 0,
            x: saved?.x ?? Math.cos(angle) * radius,
            y: saved?.y ?? Math.sin(angle) * radius,
            vx: saved?.vx ?? 0,
            vy: saved?.vy ?? 0,
        };
    });

    return { nodes, edges };
}