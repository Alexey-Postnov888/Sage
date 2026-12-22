import type { Project } from '../../../types';
import type {
    GraphEdge,
    GraphNode,
    GraphPathResult,
    GraphPositionsMap,
    GraphSettings,
} from '../../../types/graph';
import { MIN_SIMULATION_ALPHA, stepGraphSimulation } from '../graphPhysics';
import type { CameraState } from './graphCanvasHitTest';
import { drawGraphEdgesLayer, drawShiftLinkingLine } from './graphCanvasEdges';
import { drawGraphNodesLayer } from './graphCanvasNodes';
import { drawFolderClustersLayer, drawProjectSpacesLayer } from './graphCanvasSpaces';

export interface RenderGraphFrameParams {
    ctx: CanvasRenderingContext2D;
    width: number;
    height: number;
    nodes: GraphNode[];
    edges: GraphEdge[];
    projects: Project[];
    cfg: GraphSettings;
    cam: CameraState;
    targetCamera: CameraState | null;
    draggedId: string | null;
    alpha: number;
    positionsCache: GraphPositionsMap;
    activeNoteId: string | null;
    query: string;
    folderHighlightSet: Set<string> | null;
    selectedMultiSet: Set<string>;
    activePath: GraphPathResult | null;
    pathStartId: string | null;
    hoverId: string | null;
    hoveredEdgeId: string | null;
    selectedEdgeId: string | null;
    linkingFromId: string | null;
    linkingTargetId: string | null;
    linkingCursorWorld: { x: number; y: number };
}

export interface RenderGraphFrameResult {
    nextAlpha: number;
    nextTargetCamera: CameraState | null;
}

export function renderGraphFrame({
                                     ctx,
                                     width,
                                     height,
                                     nodes,
                                     edges,
                                     projects,
                                     cfg,
                                     cam,
                                     targetCamera,
                                     draggedId,
                                     alpha,
                                     positionsCache,
                                     activeNoteId,
                                     query,
                                     folderHighlightSet,
                                     selectedMultiSet,
                                     activePath,
                                     pathStartId,
                                     hoverId,
                                     hoveredEdgeId,
                                     selectedEdgeId,
                                     linkingFromId,
                                     linkingTargetId,
                                     linkingCursorWorld,
                                 }: RenderGraphFrameParams): RenderGraphFrameResult {
    let nextTargetCamera = targetCamera;
    if (nextTargetCamera) {
        const lerp = 0.16;
        cam.x += (nextTargetCamera.x - cam.x) * lerp;
        cam.y += (nextTargetCamera.y - cam.y) * lerp;
        cam.zoom += (nextTargetCamera.zoom - cam.zoom) * lerp;

        if (
            Math.abs(nextTargetCamera.x - cam.x) < 0.5 &&
            Math.abs(nextTargetCamera.y - cam.y) < 0.5 &&
            Math.abs(nextTargetCamera.zoom - cam.zoom) < 0.004
        ) {
            cam.x = nextTargetCamera.x;
            cam.y = nextTargetCamera.y;
            cam.zoom = nextTargetCamera.zoom;
            nextTargetCamera = null;
        }
    }

    let nextAlpha = alpha;
    const stepped = stepGraphSimulation(nodes, edges, cfg, draggedId, nextAlpha);
    if (stepped) {
        if (!draggedId) {
            nextAlpha = nextAlpha > MIN_SIMULATION_ALPHA ? nextAlpha * 0.986 : 0;
        }
        for (const node of nodes) {
            positionsCache.set(node.id, {
                x: node.x,
                y: node.y,
                vx: node.vx,
                vy: node.vy,
            });
        }
    }

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#111113';
    ctx.fillRect(0, 0, width, height);

    const gridSpacing = 48 * cam.zoom;
    if (gridSpacing >= 18) {
        const offsetX = (((width / 2 + cam.x) % gridSpacing) + gridSpacing) % gridSpacing;
        const offsetY = (((height / 2 + cam.y) % gridSpacing) + gridSpacing) % gridSpacing;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
        for (let gx = offsetX; gx < width; gx += gridSpacing) {
            for (let gy = offsetY; gy < height; gy += gridSpacing) {
                ctx.fillRect(gx, gy, 1.2, 1.2);
            }
        }
    }

    ctx.save();
    ctx.translate(width / 2 + cam.x, height / 2 + cam.y);
    ctx.scale(cam.zoom, cam.zoom);

    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const hasFolderHighlight = Boolean(folderHighlightSet && folderHighlightSet.size > 0);
    const hasActivePath = Boolean(activePath);
    const pathNodeSet = activePath ? new Set(activePath.nodeIds) : null;
    const pathEdgeSet = activePath ? new Set(activePath.edgeIds) : null;

    drawProjectSpacesLayer(ctx, nodes, projects, cfg, cam.zoom);
    drawFolderClustersLayer(
        ctx,
        nodes,
        cfg,
        cam.zoom,
        folderHighlightSet,
        hasFolderHighlight,
        hasActivePath
    );
    drawGraphEdgesLayer({
        ctx,
        edges,
        nodeMap,
        cfg,
        zoom: cam.zoom,
        hoverId,
        hoveredEdgeId,
        selectedEdgeId,
        folderHighlightSet,
        hasFolderHighlight,
        pathEdgeSet,
        hasActivePath,
    });

    if (linkingFromId) {
        const fromNode = nodeMap.get(linkingFromId);
        const targetNode = linkingTargetId ? nodeMap.get(linkingTargetId) : undefined;
        drawShiftLinkingLine(ctx, fromNode, targetNode, linkingCursorWorld, cam.zoom);
    }

    drawGraphNodesLayer({
        ctx,
        nodes,
        cfg,
        zoom: cam.zoom,
        activeNoteId,
        hoverId,
        query,
        folderHighlightSet,
        hasFolderHighlight,
        selectedMultiSet,
        pathNodeSet,
        pathStartId,
        hasActivePath,
    });

    ctx.restore();

    return { nextAlpha, nextTargetCamera };
}