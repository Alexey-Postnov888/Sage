import type { GraphEdge, GraphNode, GraphSettings } from '../../types/graph';
import { axialToWorld, computeUniformHoneycombRadius } from '../../utils/graphGeometry';

export const MIN_SIMULATION_ALPHA = 0.004;

export function getNodeRadius(
    node: Pick<GraphNode, 'kind' | 'degree' | 'childCount' | 'isCollapsed' | 'depth'>
): number {
    if (node.kind === 'folder') {
        const isSubfolder = (node.depth ?? 0) > 0;
        const weight = Math.max(node.childCount, node.degree, 1);
        const base = node.isCollapsed ? (isSubfolder ? 13 : 15) : isSubfolder ? 10.5 : 13;
        return Math.min(isSubfolder ? 19 : 24, base + Math.sqrt(weight) * 1.9);
    }
    return Math.min(18, 5.5 + Math.sqrt(Math.max(node.degree, 0)) * 3.1);
}

function generateHexSpiralCoords(count: number): Array<{ q: number; r: number }> {
    if (count <= 0) return [];
    const coords: Array<{ q: number; r: number }> = [{ q: 0, r: 0 }];
    if (count === 1) return coords;

    const dirs = [
        { q: 1, r: 0 },
        { q: 0, r: 1 },
        { q: -1, r: 1 },
        { q: -1, r: 0 },
        { q: 0, r: -1 },
        { q: 1, r: -1 },
    ];

    let ring = 1;
    while (coords.length < count) {
        let q = dirs[4].q * ring;
        let r = dirs[4].r * ring;

        for (let d = 0; d < 6 && coords.length < count; d++) {
            const step = dirs[d];
            for (let s = 0; s < ring && coords.length < count; s++) {
                coords.push({ q, r });
                q += step.q;
                r += step.r;
            }
        }
        ring++;
    }

    return coords;
}

export function stepGraphSimulation(
    nodes: GraphNode[],
    edges: GraphEdge[],
    settings: GraphSettings,
    draggedNodeId: string | null,
    alpha: number
): boolean {
    if (nodes.length === 0) return false;
    if (alpha < MIN_SIMULATION_ALPHA && !draggedNodeId) return false;

    const effectiveAlpha = draggedNodeId ? Math.max(alpha, 0.25) : alpha;
    const indexById = new Map<string, number>();
    nodes.forEach((n, idx) => indexById.set(n.id, idx));

    const forcesX = new Float64Array(nodes.length);
    const forcesY = new Float64Array(nodes.length);

    const isWorkspaceScope = settings.scope === 'workspace';

    // Собираем метаданные проектов строго по projectId и сортируем по отображаемому имени
    const projectLabels = new Map<string, string>();
    for (const n of nodes) {
        if (!n.projectId) continue;
        if (!projectLabels.has(n.projectId)) {
            projectLabels.set(n.projectId, n.projectName ?? n.projectId);
        }
    }

    const distinctProjectIds = Array.from(projectLabels.keys()).sort((a, b) => {
        const titleA = projectLabels.get(a) ?? a;
        const titleB = projectLabels.get(b) ?? b;
        return titleA.localeCompare(titleB, 'ru');
    });

    const cellRadius = computeUniformHoneycombRadius(nodes);
    const coords = generateHexSpiralCoords(distinctProjectIds.length);
    const cellCenterByProject = new Map<string, { x: number; y: number }>();

    if (isWorkspaceScope && distinctProjectIds.length > 0) {
        distinctProjectIds.forEach((pid, idx) => {
            const { q, r } = coords[idx];
            cellCenterByProject.set(pid, axialToWorld(q, r, cellRadius));
        });
    }

    // 1. Отталкивание узлов (в workspace — только внутри своего проекта)
    const maxPairChecks = 300_000;
    const totalPairs = (nodes.length * (nodes.length - 1)) / 2;
    const stride = totalPairs > maxPairChecks ? Math.ceil(totalPairs / maxPairChecks) : 1;

    let pairCounter = 0;
    for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const radiusA = getNodeRadius(a);

        for (let j = i + 1; j < nodes.length; j++) {
            pairCounter++;
            if (stride > 1 && pairCounter % stride !== 0) continue;

            const b = nodes[j];
            if (isWorkspaceScope && a.projectId !== b.projectId) continue;

            const radiusB = getNodeRadius(b);

            let dx = b.x - a.x;
            let dy = b.y - a.y;

            if (dx === 0 && dy === 0) {
                dx = (i - j) * 0.1 + 0.05;
                dy = 0.05;
            }

            const distSq = dx * dx + dy * dy + 25;
            const dist = Math.sqrt(distSq);

            const sameCluster =
                (a.rootFolderId ?? a.folderId) !== null &&
                (a.rootFolderId ?? a.folderId) === (b.rootFolderId ?? b.folderId);

            let pairRepulsionMultiplier = 1;
            if (a.kind === 'folder' && b.kind === 'folder') {
                pairRepulsionMultiplier = sameCluster ? 1.05 : 1.5;
            } else if (sameCluster) {
                pairRepulsionMultiplier = 0.75;
            }

            let force = (settings.repulsion * pairRepulsionMultiplier * stride) / distSq;

            const minSpacing = radiusA + radiusB + 18;
            if (dist < minSpacing) {
                force += (minSpacing - dist) * 0.22;
            }

            const ux = dx / dist;
            const uy = dy / dist;

            forcesX[i] -= ux * force;
            forcesY[i] -= uy * force;
            forcesX[j] += ux * force;
            forcesY[j] += uy * force;
        }
    }

    // 2. Притяжение по рёбрам (межпроектные связи не тянут узлы в чужие соты)
    for (const edge of edges) {
        const i = indexById.get(edge.source);
        const j = indexById.get(edge.target);
        if (i === undefined || j === undefined) continue;

        const a = nodes[i];
        const b = nodes[j];
        if (isWorkspaceScope && a.projectId !== b.projectId) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 0.01;

        const isHierarchy = edge.kind === 'hierarchy';
        const isSubfolderEdge = isHierarchy && a.kind === 'folder' && b.kind === 'folder';
        const springStrength = isHierarchy ? 0.085 : 0.038;
        const targetDist = isSubfolderEdge
            ? Math.max(54, settings.linkDistance * 0.58)
            : isHierarchy
                ? Math.max(46, settings.linkDistance * 0.48)
                : settings.linkDistance + (a.degree + b.degree) * 1.5;

        const diff = dist - targetDist;
        const fx = (dx / dist) * diff * springStrength;
        const fy = (dy / dist) * diff * springStrength;

        forcesX[i] += fx;
        forcesY[i] += fy;
        forcesX[j] -= fx;
        forcesY[j] -= fy;
    }

    // 3. Притяжение к центру своей соты + удержание внутри апофемы
    const damping = 0.82;
    const maxSpeed = 16;
    const apothem = cellRadius * 0.866;

    for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        if (node.id === draggedNodeId || node.isPinned) continue;

        const hasCell = isWorkspaceScope && node.projectId && cellCenterByProject.has(node.projectId);
        const cellCenter = hasCell
            ? cellCenterByProject.get(node.projectId!)!
            : { x: 0, y: 0 };

        const gravity =
            node.kind === 'folder'
                ? settings.centerForce * 1.1
                : node.degree === 0
                    ? settings.centerForce * 0.65
                    : settings.centerForce;

        forcesX[i] += (cellCenter.x - node.x) * (hasCell ? 0.045 : gravity);
        forcesY[i] += (cellCenter.y - node.y) * (hasCell ? 0.045 : gravity);

        node.vx = (node.vx + forcesX[i] * effectiveAlpha) * damping;
        node.vy = (node.vy + forcesY[i] * effectiveAlpha) * damping;

        const speed = Math.hypot(node.vx, node.vy);
        if (speed > maxSpeed) {
            node.vx = (node.vx / speed) * maxSpeed;
            node.vy = (node.vy / speed) * maxSpeed;
        }

        node.x += node.vx;
        node.y += node.vy;

        if (hasCell) {
            const dx = node.x - cellCenter.x;
            const dy = node.y - cellCenter.y;
            const maxInner = Math.max(48, apothem - getNodeRadius(node) - 34);
            const dist = Math.hypot(dx, dy);
            if (dist > maxInner) {
                const ux = dx / (dist || 1);
                const uy = dy / (dist || 1);
                node.x = cellCenter.x + ux * maxInner;
                node.y = cellCenter.y + uy * maxInner;
                const vn = node.vx * ux + node.vy * uy;
                if (vn > 0) {
                    node.vx -= ux * vn * 0.9;
                    node.vy -= uy * vn * 0.9;
                }
            }
        }
    }

    return true;
}

export interface GraphBounds {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    width: number;
    height: number;
    centerX: number;
    centerY: number;
}

export function computeGraphBounds(nodes: GraphNode[]): GraphBounds | null {
    if (nodes.length === 0) return null;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const node of nodes) {
        const r = getNodeRadius(node) + 32;
        if (node.x - r < minX) minX = node.x - r;
        if (node.x + r > maxX) maxX = node.x + r;
        if (node.y - r < minY) minY = node.y - r;
        if (node.y + r > maxY) maxY = node.y + r;
    }

    return {
        minX,
        maxX,
        minY,
        maxY,
        width: Math.max(maxX - minX, 1),
        height: Math.max(maxY - minY, 1),
        centerX: (minX + maxX) / 2,
        centerY: (minY + maxY) / 2,
    };
}