export type LinkOrigin = 'manual' | 'wikilink' | 'both';

export type GraphScope = 'workspace' | 'global' | 'local';

export type GraphNodeKind = 'note' | 'folder';

export type GraphEdgeKind = 'note-link' | 'hierarchy';

export interface GraphNodePosition {
    x: number;
    y: number;
    vx: number;
    vy: number;
}

export type GraphPositionsMap = Map<string, GraphNodePosition>;

export interface GraphNode {
    id: string;
    kind: GraphNodeKind;
    entityId: string;
    projectId: string;
    title: string;
    folderId: string | null;
    folderName: string;
    color: string;
    degree: number;
    incomingCount: number;
    outgoingCount: number;
    childCount: number;
    isCollapsed?: boolean;
    isPinned?: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
}

export interface GraphEdge {
    id: string;
    kind: GraphEdgeKind;
    source: string;
    target: string;
    origin: LinkOrigin;
    isBidirectional: boolean;
    label?: string | null;
    projectId?: string;
    manualSourceNoteId?: string;
    manualTargetNoteId?: string;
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
    showFolderNodes: boolean;
    showFolderClusters: boolean;
    showArrows: boolean;
    showLabels: boolean;
    showEdgeLabels: boolean;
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
    showFolderNodes: true,
    showFolderClusters: true,
    showArrows: true,
    showLabels: true,
    showEdgeLabels: true,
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

export interface GraphPathResult {
    nodeIds: string[];
    edgeIds: string[];
    distance: number;
}