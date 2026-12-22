import type { GraphEdge, GraphNode, GraphSettings } from '../../../types/graph';
import { getNodeRadius } from '../graphPhysics';
import { hexToRgba } from './graphCanvasColors';
import { drawArrowHead } from './graphCanvasShapes';

interface DrawEdgesParams {
    ctx: CanvasRenderingContext2D;
    edges: GraphEdge[];
    nodeMap: Map<string, GraphNode>;
    cfg: GraphSettings;
    zoom: number;
    hoverId: string | null;
    hoveredEdgeId: string | null;
    selectedEdgeId: string | null;
    folderHighlightSet: Set<string> | null;
    hasFolderHighlight: boolean;
    pathEdgeSet: Set<string> | null;
    hasActivePath: boolean;
}

export function drawGraphEdgesLayer({
                                        ctx,
                                        edges,
                                        nodeMap,
                                        cfg,
                                        zoom,
                                        hoverId,
                                        hoveredEdgeId,
                                        selectedEdgeId,
                                        folderHighlightSet,
                                        hasFolderHighlight,
                                        pathEdgeSet,
                                        hasActivePath,
                                    }: DrawEdgesParams) {
    for (const edge of edges) {
        const a = nodeMap.get(edge.source);
        const b = nodeMap.get(edge.target);
        if (!a || !b) continue;

        const isHierarchy = edge.kind === 'hierarchy';
        const isPathEdge = Boolean(pathEdgeSet?.has(edge.id));
        const isHoveredEdge = edge.id === hoveredEdgeId;
        const isSelectedEdge = edge.id === selectedEdgeId;

        const inHighlightedFolder =
            hasFolderHighlight &&
            ((a.folderId !== null && folderHighlightSet!.has(a.folderId)) ||
                (b.folderId !== null && folderHighlightSet!.has(b.folderId)));

        const bothInHighlightedFolder =
            hasFolderHighlight &&
            a.folderId !== null &&
            b.folderId !== null &&
            folderHighlightSet!.has(a.folderId) &&
            folderHighlightSet!.has(b.folderId);

        const isNodeHighlighted =
            hoverId !== null && (edge.source === hoverId || edge.target === hoverId);

        const isHighlighted =
            isPathEdge ||
            isHoveredEdge ||
            isSelectedEdge ||
            isNodeHighlighted ||
            bothInHighlightedFolder;

        const isDimmed =
            !isPathEdge &&
            !isHoveredEdge &&
            !isSelectedEdge &&
            ((hasActivePath && !isPathEdge) || (hasFolderHighlight && !inHighlightedFolder));

        let strokeColor: string;
        if (isPathEdge) {
            strokeColor = 'rgba(52, 211, 153, 0.96)';
        } else if (isHierarchy) {
            strokeColor = isDimmed
                ? 'rgba(148, 163, 184, 0.04)'
                : hexToRgba(a.color, isHighlighted ? 0.55 : 0.28);
        } else if (isSelectedEdge || isHoveredEdge) {
            strokeColor = 'rgba(251, 191, 36, 0.95)';
        } else if (isHighlighted) {
            strokeColor =
                edge.origin === 'wikilink'
                    ? 'rgba(192, 132, 252, 0.95)'
                    : edge.origin === 'both'
                        ? 'rgba(129, 140, 248, 0.95)'
                        : 'rgba(96, 165, 250, 0.95)';
        } else if (isDimmed) {
            strokeColor = 'rgba(148, 163, 184, 0.08)';
        } else {
            strokeColor =
                edge.origin === 'wikilink'
                    ? 'rgba(167, 139, 250, 0.45)'
                    : edge.origin === 'both'
                        ? 'rgba(129, 140, 248, 0.54)'
                        : 'rgba(96, 165, 250, 0.46)';
        }

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth =
            (isPathEdge
                ? 3.1
                : isSelectedEdge || isHoveredEdge
                    ? 2.6
                    : isHierarchy
                        ? 1.05
                        : isHighlighted
                            ? 2.15
                            : 1.3) / zoom;

        if (isHierarchy) {
            ctx.setLineDash([2.5 / zoom, 3.5 / zoom]);
        } else if (edge.origin === 'wikilink') {
            ctx.setLineDash([4.5 / zoom, 3 / zoom]);
        } else {
            ctx.setLineDash([]);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        if (!isHierarchy && cfg.showArrows && !isDimmed && zoom >= 0.45) {
            const arrowSize = (isHighlighted || isPathEdge ? 7.5 : 5.5) / Math.max(zoom, 0.75);
            ctx.fillStyle = strokeColor;
            drawArrowHead(ctx, a.x, a.y, b.x, b.y, getNodeRadius(b), arrowSize);
            if (edge.isBidirectional) {
                drawArrowHead(ctx, b.x, b.y, a.x, a.y, getNodeRadius(a), arrowSize);
            }
        }

        if (
            !isHierarchy &&
            edge.label &&
            cfg.showEdgeLabels &&
            !isDimmed &&
            (zoom >= 0.65 || isHighlighted || isHoveredEdge || isSelectedEdge)
        ) {
            const midX = (a.x + b.x) / 2;
            const midY = (a.y + b.y) / 2;
            const fontSize = Math.max(9, Math.min(11, 10 / Math.sqrt(zoom)));
            ctx.font = `500 ${fontSize}px system-ui, -apple-system, sans-serif`;
            const text = edge.label.length > 22 ? `${edge.label.slice(0, 21)}…` : edge.label;
            const textWidth = ctx.measureText(text).width;
            const padX = 5 / zoom;
            const padY = 2.5 / zoom;
            const boxW = textWidth + padX * 2;
            const boxH = fontSize + padY * 2;

            ctx.fillStyle = 'rgba(17, 17, 21, 0.9)';
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 0.8 / zoom;
            ctx.beginPath();
            ctx.rect(midX - boxW / 2, midY - boxH / 2, boxW, boxH);
            ctx.fill();
            ctx.stroke();

            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#e2e8f0';
            ctx.fillText(text, midX, midY);
        }
    }
}

export function drawShiftLinkingLine(
    ctx: CanvasRenderingContext2D,
    fromNode: GraphNode | undefined,
    targetNode: GraphNode | undefined,
    cursorWorld: { x: number; y: number },
    zoom: number
) {
    if (!fromNode) return;
    const endX = targetNode ? targetNode.x : cursorWorld.x;
    const endY = targetNode ? targetNode.y : cursorWorld.y;

    ctx.beginPath();
    ctx.moveTo(fromNode.x, fromNode.y);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = targetNode ? 'rgba(52, 211, 153, 0.95)' : 'rgba(96, 165, 250, 0.9)';
    ctx.lineWidth = 2.2 / zoom;
    ctx.setLineDash([6 / zoom, 4 / zoom]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (targetNode) {
        ctx.beginPath();
        ctx.arc(targetNode.x, targetNode.y, getNodeRadius(targetNode) + 5 / zoom, 0, Math.PI * 2);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2 / zoom;
        ctx.stroke();
    }
}