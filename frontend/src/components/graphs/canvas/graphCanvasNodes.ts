import type { GraphNode, GraphSettings } from '../../../types/graph';
import { getNodeRadius } from '../graphPhysics';
import { adjustHexColor, hexToRgba } from './graphCanvasColors';
import { drawFolderGlyph } from './graphCanvasShapes';

interface DrawNodesParams {
    ctx: CanvasRenderingContext2D;
    nodes: GraphNode[];
    cfg: GraphSettings;
    zoom: number;
    activeNoteId: string | null;
    hoverId: string | null;
    query: string;
    folderHighlightSet: Set<string> | null;
    hasFolderHighlight: boolean;
    selectedMultiSet: Set<string>;
    pathNodeSet: Set<string> | null;
    pathStartId: string | null;
    hasActivePath: boolean;
}

export function drawGraphNodesLayer({
                                        ctx,
                                        nodes,
                                        cfg,
                                        zoom,
                                        activeNoteId,
                                        hoverId,
                                        query,
                                        folderHighlightSet,
                                        hasFolderHighlight,
                                        selectedMultiSet,
                                        pathNodeSet,
                                        pathStartId,
                                        hasActivePath,
                                    }: DrawNodesParams) {
    for (const node of nodes) {
        const radius = getNodeRadius(node);
        const isFolder = node.kind === 'folder';
        const isSubfolder = isFolder && (node.depth ?? 0) > 0;
        const isActive = node.id === activeNoteId;
        const isHovered = node.id === hoverId;
        const isMultiSelected = selectedMultiSet.has(node.id);
        const isOnPath = Boolean(pathNodeSet?.has(node.id));
        const isPathOrigin = node.id === pathStartId;
        const inHighlightedFolder =
            hasFolderHighlight &&
            node.folderId !== null &&
            folderHighlightSet!.has(node.folderId);

        const matchesSearch =
            query.length > 0 &&
            (node.title.toLowerCase().includes(query) ||
                node.folderName.toLowerCase().includes(query));

        const isDimmed =
            !isHovered &&
            !matchesSearch &&
            !isMultiSelected &&
            !isOnPath &&
            !isPathOrigin &&
            ((hasActivePath && !isOnPath) || (hasFolderHighlight && !inHighlightedFolder));

        const drawRadius = isActive ? radius + 2.2 / zoom : radius;

        if (
            isActive ||
            isHovered ||
            matchesSearch ||
            isMultiSelected ||
            isOnPath ||
            isPathOrigin ||
            inHighlightedFolder
        ) {
            ctx.beginPath();
            ctx.arc(
                node.x,
                node.y,
                drawRadius + (isActive ? 8.5 : 5.5) / zoom,
                0,
                Math.PI * 2
            );
            ctx.fillStyle = matchesSearch
                ? 'rgba(251, 191, 36, 0.24)'
                : isOnPath || isPathOrigin
                    ? 'rgba(52, 211, 153, 0.24)'
                    : isMultiSelected
                        ? 'rgba(192, 132, 252, 0.26)'
                        : isActive
                            ? hexToRgba(node.color, 0.34)
                            : inHighlightedFolder
                                ? hexToRgba(node.color, 0.22)
                                : 'rgba(147, 197, 253, 0.16)';
            ctx.fill();
        }

        if (isActive) {
            ctx.beginPath();
            ctx.arc(node.x, node.y, drawRadius + 5.2 / zoom, 0, Math.PI * 2);
            ctx.lineWidth = 2.2 / zoom;
            ctx.strokeStyle = adjustHexColor(node.color, 0.55);
            ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(node.x, node.y, drawRadius, 0, Math.PI * 2);

        if (isFolder) {
            ctx.fillStyle = isDimmed
                ? '#1c1f26'
                : isActive
                    ? adjustHexColor(node.color, -0.45)
                    : isSubfolder
                        ? '#16181f'
                        : '#1d2029';
            ctx.fill();
            ctx.lineWidth =
                (isActive ? 3.2 : node.isCollapsed ? 2.6 : isSubfolder ? 1.6 : 2.1) / zoom;
            ctx.strokeStyle = isDimmed
                ? '#323744'
                : matchesSearch
                    ? '#fbbf24'
                    : isActive
                        ? adjustHexColor(node.color, 0.55)
                        : node.color;
            if (isSubfolder && !node.isCollapsed) {
                ctx.setLineDash([3.5 / zoom, 2.5 / zoom]);
            }
            ctx.stroke();
            ctx.setLineDash([]);

            if (node.isCollapsed && node.childCount > 0) {
                const countSize = Math.max(9.5, radius * 0.72);
                ctx.font = `700 ${countSize}px system-ui, -apple-system, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = isDimmed ? '#64748b' : '#f8fafc';
                ctx.fillText(String(node.childCount), node.x, node.y + 0.5);
            } else {
                drawFolderGlyph(
                    ctx,
                    node.x,
                    node.y,
                    radius * (isSubfolder ? 0.64 : 0.72),
                    isDimmed
                        ? '#475569'
                        : isActive
                            ? adjustHexColor(node.color, 0.45)
                            : node.color
                );
            }
        } else {
            const baseFill = node.degree === 0 && !cfg.colorByFolder ? '#64748b' : node.color;

            if (matchesSearch) {
                ctx.fillStyle = '#fbbf24';
            } else if (isOnPath || isPathOrigin) {
                ctx.fillStyle = '#34d399';
            } else if (isDimmed) {
                ctx.fillStyle = '#2b2f3a';
            } else if (isActive) {
                ctx.fillStyle = adjustHexColor(baseFill, 0.36);
            } else {
                ctx.fillStyle = baseFill;
            }
            ctx.fill();

            if (isActive || isHovered || matchesSearch || isOnPath || isPathOrigin) {
                ctx.lineWidth = (isActive ? 3.2 : 2) / zoom;
                ctx.strokeStyle = matchesSearch
                    ? '#fef08a'
                    : isOnPath || isPathOrigin
                        ? '#a7f3d0'
                        : isActive
                            ? '#ffffff'
                            : '#f8fafc';
                ctx.stroke();
            }
        }

        if (isMultiSelected) {
            ctx.beginPath();
            ctx.arc(node.x, node.y, drawRadius + 3.4 / zoom, 0, Math.PI * 2);
            ctx.lineWidth = 2 / zoom;
            ctx.strokeStyle = '#c084fc';
            ctx.stroke();
        }

        if (node.isPinned && !isDimmed) {
            const pinX = node.x + radius * 0.75;
            const pinY = node.y - radius * 0.75;
            ctx.beginPath();
            ctx.arc(pinX, pinY, 3 / Math.max(zoom, 0.75), 0, Math.PI * 2);
            ctx.fillStyle = '#fbbf24';
            ctx.fill();
        }

        const shouldDrawLabel =
            isHovered ||
            isActive ||
            matchesSearch ||
            isMultiSelected ||
            isOnPath ||
            isPathOrigin ||
            inHighlightedFolder ||
            (isFolder && !isDimmed && zoom >= 0.35) ||
            (cfg.showLabels && !isDimmed && (zoom >= 0.65 || (zoom >= 0.42 && node.degree >= 3)));

        if (shouldDrawLabel) {
            const baseFont = isFolder ? (isSubfolder ? 11 : 12) : 11.5;
            const fontSize = Math.max(10, Math.min(13.5, baseFont / Math.sqrt(zoom)));
            ctx.font = `${
                isFolder || isActive || isHovered || isMultiSelected ? '600 ' : '500 '
            }${fontSize}px system-ui, -apple-system, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';

            const labelY = node.y + drawRadius + 5 / zoom;
            const rawTitle =
                isFolder && node.isCollapsed ? `${node.title} (${node.childCount})` : node.title;
            const displayTitle = rawTitle.length > 34 ? `${rawTitle.slice(0, 33)}…` : rawTitle;

            ctx.lineWidth = 3 / zoom;
            ctx.strokeStyle = 'rgba(17, 17, 19, 0.9)';
            ctx.strokeText(displayTitle, node.x, labelY);

            ctx.fillStyle = matchesSearch
                ? '#fde68a'
                : isOnPath || isPathOrigin
                    ? '#a7f3d0'
                    : isMultiSelected
                        ? '#e9d5ff'
                        : isActive
                            ? adjustHexColor(node.color, 0.65)
                            : isHovered || isFolder
                                ? '#f8fafc'
                                : 'rgba(226, 232, 240, 0.9)';
            ctx.fillText(displayTitle, node.x, labelY);
        }
    }
}