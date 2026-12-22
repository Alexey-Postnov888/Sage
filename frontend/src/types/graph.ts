export type LinkOrigin = 'manual' | 'wikilink' | 'both';

export type GraphScope = 'global' | 'local';

export interface GraphNodePosition {
    x: number;
    y: number;
    vx: number;
    vy: number;
}

export interface GraphNode {
    id: string;
    title: string;
    folderId: string | null;
    folderName: string;
    color: string;
    degree: number;
    incomingCount: number;
    outgoingCount: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    isPinned?: boolean;
}

export interface GraphEdge {
    id: string;
    source: string;
    target: string;
    origin: LinkOrigin;
    isBidirectional: boolean;
    label?: string | null;
}

export interface GraphData {
    nodes: GraphNode[];
    edges: GraphEdge[];
}

export interface GraphSettings {
    scope: GraphScope;
    localDepth: number;
    showOrphans: boolean;
    showWikiLinks: boolean;
    showManualLinks: boolean;
    showArrows: boolean;
    showLabels: boolean;
    colorByFolder: boolean;
    repulsion: number;
    linkDistance: number;
    centerForce: number;
}

export const DEFAULT_GRAPH_SETTINGS: GraphSettings = {
    scope: 'global',
    localDepth: 2,
    showOrphans: true,
    showWikiLinks: true,
    showManualLinks: true,
    showArrows: true,
    showLabels: true,
    colorByFolder: true,
    repulsion: 2800,
    linkDistance: 125,
    centerForce: 0.014,
};

export interface NoteLinkEntry {
    noteId: string;
    origin: LinkOrigin;
    label?: string | null;
}

export interface NoteConnections {
    outgoing: NoteLinkEntry[];
    incoming: NoteLinkEntry[];
}