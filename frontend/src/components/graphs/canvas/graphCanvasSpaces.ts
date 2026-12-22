import type { Project } from '../../../types';
import type { GraphNode, GraphSettings, SpaceBox } from '../../../types/graph';
import {
    buildFolderClusterHulls,
    buildProjectSpaces,
    buildUniformHoneycombSpaces,
    type HexSpace,
} from '../../../utils/graphGeometry';
import { hexToRgba } from './graphCanvasColors';
import { drawHexagon, drawRoundedPolygon, drawRoundedRect } from './graphCanvasShapes';

function drawProjectHexSpace(
    ctx: CanvasRenderingContext2D,
    hex: HexSpace,
    zoom: number
) {
    ctx.save();
    drawRoundedPolygon(ctx, hex.vertices, 20);
    ctx.fillStyle = hexToRgba(hex.color, 0.06);
    ctx.fill();

    ctx.lineWidth = 1.65 / Math.max(zoom, 0.35);
    ctx.strokeStyle = hexToRgba(hex.color, 0.58);
    ctx.stroke();

    const topVertex = hex.vertices[0];
    const badgeY = topVertex.y + 30;
    const fontSize = Math.max(10, Math.min(12.5, 11.5 / Math.sqrt(Math.max(zoom, 0.35))));
    ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
    const label = `${hex.title} · ${hex.noteCount}`;
    const textW = ctx.measureText(label).width;
    const pillW = textW + 26;
    const pillH = fontSize + 8;

    drawRoundedRect(ctx, hex.cx - pillW / 2, badgeY - pillH / 2, pillW, pillH, 8);
    ctx.fillStyle = 'rgba(17, 17, 21, 0.9)';
    ctx.fill();
    ctx.lineWidth = 1 / Math.max(zoom, 0.4);
    ctx.strokeStyle = hexToRgba(hex.color, 0.6);
    ctx.stroke();

    drawHexagon(ctx, hex.cx - pillW / 2 + 11, badgeY, 5);
    ctx.fillStyle = hex.color;
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText(label, hex.cx - pillW / 2 + 20, badgeY + 0.5);
    ctx.restore();
}

function drawProjectRectSpace(
    ctx: CanvasRenderingContext2D,
    box: SpaceBox,
    zoom: number
) {
    ctx.save();
    drawRoundedRect(ctx, box.x, box.y, box.width, box.height, 18);
    ctx.fillStyle = hexToRgba(box.color, 0.055);
    ctx.fill();

    ctx.lineWidth = 1.65 / Math.max(zoom, 0.35);
    ctx.strokeStyle = hexToRgba(box.color, 0.58);
    ctx.stroke();

    const badgeX = box.x + 16;
    const badgeY = box.y + 22;
    const fontSize = Math.max(10, Math.min(12.5, 11.5 / Math.sqrt(Math.max(zoom, 0.35))));
    ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
    const label = `${box.title} · ${box.noteCount}`;
    const textW = ctx.measureText(label).width;
    const pillW = textW + 24;
    const pillH = fontSize + 8;

    drawRoundedRect(ctx, badgeX, badgeY - pillH / 2, pillW, pillH, 7);
    ctx.fillStyle = 'rgba(17, 17, 21, 0.9)';
    ctx.fill();
    ctx.lineWidth = 1 / Math.max(zoom, 0.4);
    ctx.strokeStyle = hexToRgba(box.color, 0.55);
    ctx.stroke();

    ctx.fillStyle = box.color || '#818cf8';
    ctx.beginPath();
    ctx.arc(badgeX + 10, badgeY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText(label, badgeX + 18, badgeY + 0.5);
    ctx.restore();
}

export function drawProjectSpacesLayer(
    ctx: CanvasRenderingContext2D,
    nodes: GraphNode[],
    projects: Project[],
    cfg: GraphSettings,
    zoom: number
) {
    if (!cfg.showSpaces || cfg.scope !== 'workspace' || nodes.length === 0) return;

    try {
        if (cfg.spaceShape === 'rect') {
            const rectSpaces = buildProjectSpaces(nodes, projects, 60);
            for (const box of rectSpaces) {
                drawProjectRectSpace(ctx, box, zoom);
            }
        } else {
            const hexSpaces = buildUniformHoneycombSpaces(nodes, projects);
            for (const hexSpace of hexSpaces) {
                drawProjectHexSpace(ctx, hexSpace, zoom);
            }
        }
    } catch {
        // Не прерываем отрисовку узлов при ошибке расчёта пространства
    }
}

export function drawFolderClustersLayer(
    ctx: CanvasRenderingContext2D,
    nodes: GraphNode[],
    cfg: GraphSettings,
    zoom: number,
    folderHighlightSet: Set<string> | null,
    hasFolderHighlight: boolean,
    hasActivePath: boolean
) {
    if (
        !cfg.showFolderClusters ||
        nodes.length === 0 ||
        (cfg.scope === 'workspace' && !hasFolderHighlight)
    ) {
        return;
    }

    try {
        const clusters = buildFolderClusterHulls(nodes, 30);
        for (const cluster of clusters) {
            const isClusterFocused =
                hasFolderHighlight && folderHighlightSet!.has(cluster.folderId);
            const isClusterDimmed =
                (hasFolderHighlight && !isClusterFocused) || hasActivePath;

            if (cfg.scope === 'workspace' && !isClusterFocused) continue;

            const pts = cluster.points;
            const last = pts[pts.length - 1];
            const first = pts[0];

            ctx.beginPath();
            ctx.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
            for (let i = 0; i < pts.length; i++) {
                const curr = pts[i];
                const next = pts[(i + 1) % pts.length];
                ctx.quadraticCurveTo(
                    curr.x,
                    curr.y,
                    (curr.x + next.x) / 2,
                    (curr.y + next.y) / 2
                );
            }
            ctx.closePath();

            ctx.fillStyle = hexToRgba(
                cluster.color,
                isClusterFocused ? 0.15 : isClusterDimmed ? 0.025 : 0.075
            );
            ctx.fill();

            ctx.lineWidth = (isClusterFocused ? 1.8 : 1) / zoom;
            ctx.strokeStyle = hexToRgba(
                cluster.color,
                isClusterFocused ? 0.58 : isClusterDimmed ? 0.07 : 0.24
            );
            ctx.setLineDash([6 / zoom, 4 / zoom]);
            ctx.stroke();
            ctx.setLineDash([]);

            if (zoom >= 0.45 && !isClusterDimmed) {
                const labelSize = Math.max(9.5, Math.min(12, 10.5 / Math.sqrt(zoom)));
                ctx.font = `600 ${labelSize}px system-ui, -apple-system, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'bottom';
                ctx.fillStyle = hexToRgba(cluster.color, isClusterFocused ? 0.95 : 0.7);
                const caption =
                    cluster.nodeCount > 0
                        ? `${cluster.folderName} (${cluster.nodeCount})`
                        : cluster.folderName;
                ctx.fillText(caption, cluster.labelX, cluster.labelY);
            }
        }
    } catch {
        // Не прерываем отрисовку узлов при ошибке расчёта кластера
    }
}