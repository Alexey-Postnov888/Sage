import type { Project } from '../types';
import type { GraphNode, SpaceBox } from '../types/graph';
import { getProjectColor } from './graphLinks';

export interface Point2D {
    x: number;
    y: number;
}

export interface FolderClusterHull {
    folderId: string;
    folderName: string;
    color: string;
    nodeCount: number;
    points: Point2D[];
    centerX: number;
    centerY: number;
    labelX: number;
    labelY: number;
}

export interface HexSpace {
    id: string;
    kind: 'project';
    title: string;
    color: string;
    q: number;
    r: number;
    cx: number;
    cy: number;
    radius: number;
    vertices: Point2D[];
    noteCount: number;
    folderCount: number;
}

function cross(o: Point2D, a: Point2D, b: Point2D): number {
    return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

export function computeConvexHull(points: Point2D[]): Point2D[] {
    if (points.length <= 2) return points.slice();

    const sorted = points
        .slice()
        .sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));

    const lower: Point2D[] = [];
    for (const p of sorted) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
            lower.pop();
        }
        lower.push(p);
    }

    const upper: Point2D[] = [];
    for (let i = sorted.length - 1; i >= 0; i--) {
        const p = sorted[i];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
            upper.pop();
        }
        upper.push(p);
    }

    lower.pop();
    upper.pop();
    return lower.concat(upper);
}

export function expandPolygon(hull: Point2D[], padding: number): Point2D[] {
    if (hull.length === 0) return [];

    let cx = 0;
    let cy = 0;
    for (const p of hull) {
        cx += p.x;
        cy += p.y;
    }
    cx /= hull.length;
    cy /= hull.length;

    return hull.map((p) => {
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dist = Math.hypot(dx, dy) || 1;
        return {
            x: p.x + (dx / dist) * padding,
            y: p.y + (dy / dist) * padding,
        };
    });
}

function buildCapsulePoints(a: Point2D, b: Point2D, padding: number): Point2D[] {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const nx = -uy;
    const ny = ux;

    const pts: Point2D[] = [];
    const steps = 6;

    const baseAngleB = Math.atan2(ny, nx);
    for (let i = 0; i <= steps; i++) {
        const angle = baseAngleB - (Math.PI * i) / steps;
        pts.push({
            x: b.x + Math.cos(angle) * padding,
            y: b.y + Math.sin(angle) * padding,
        });
    }

    const baseAngleA = baseAngleB + Math.PI;
    for (let i = 0; i <= steps; i++) {
        const angle = baseAngleA - (Math.PI * i) / steps;
        pts.push({
            x: a.x + Math.cos(angle) * padding,
            y: a.y + Math.sin(angle) * padding,
        });
    }

    return pts;
}

export function distanceToSegment(
    px: number,
    py: number,
    ax: number,
    ay: number,
    bx: number,
    by: number
): number {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq === 0) return Math.hypot(px - ax, py - ay);

    const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
    const projX = ax + t * abx;
    const projY = ay + t * aby;
    return Math.hypot(px - projX, py - projY);
}

export function buildFolderClusterHulls(
    nodes: GraphNode[],
    padding: number = 34
): FolderClusterHull[] {
    const groups = new Map<string, GraphNode[]>();

    for (const node of nodes) {
        const clusterFolderId = node.rootFolderId ?? node.folderId;
        if (!clusterFolderId) continue;
        const list = groups.get(clusterFolderId) ?? [];
        list.push(node);
        groups.set(clusterFolderId, list);
    }

    const clusters: FolderClusterHull[] = [];

    for (const [folderId, groupNodes] of groups.entries()) {
        if (groupNodes.length < 2) continue;

        const rawPoints: Point2D[] = groupNodes.map((n) => ({ x: n.x, y: n.y }));
        const hullPoints =
            rawPoints.length === 2
                ? buildCapsulePoints(rawPoints[0], rawPoints[1], padding)
                : expandPolygon(computeConvexHull(rawPoints), padding);

        if (hullPoints.length < 3) continue;

        let cx = 0;
        let cy = 0;
        let minY = Infinity;
        for (const p of hullPoints) {
            cx += p.x;
            cy += p.y;
            if (p.y < minY) minY = p.y;
        }
        cx /= hullPoints.length;
        cy /= hullPoints.length;

        const rootFolderNode =
            groupNodes.find((n) => n.kind === 'folder' && n.entityId === folderId) ??
            groupNodes.find((n) => n.kind === 'folder');
        const noteCount = groupNodes.filter((n) => n.kind === 'note').length;

        clusters.push({
            folderId,
            folderName: rootFolderNode?.title ?? groupNodes[0].folderName,
            color: rootFolderNode?.color ?? groupNodes[0].color,
            nodeCount: rootFolderNode?.isCollapsed ? rootFolderNode.childCount : noteCount,
            points: hullPoints,
            centerX: cx,
            centerY: cy,
            labelX: cx,
            labelY: minY - 6,
        });
    }

    return clusters;
}

export function getHexagonVertices(cx: number, cy: number, radius: number): Point2D[] {
    const verts: Point2D[] = [];
    for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        verts.push({
            x: cx + Math.cos(angle) * radius,
            y: cy + Math.sin(angle) * radius,
        });
    }
    return verts;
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

export function axialToWorld(q: number, r: number, radius: number): Point2D {
    return {
        x: Math.sqrt(3) * radius * (q + r / 2),
        y: 1.5 * radius * r,
    };
}

/**
 * Единый радиус ячейки для всех проектов воркспейса, чтобы соты были одинаковыми
 * и плотно стыковались по граням.
 */
export function computeUniformHoneycombRadius(nodes: GraphNode[]): number {
    const byProject = new Map<string, GraphNode[]>();
    for (const node of nodes) {
        if (!node.projectId) continue;
        const list = byProject.get(node.projectId) ?? [];
        list.push(node);
        byProject.set(node.projectId, list);
    }

    let maxSpread = 0;
    let maxCount = 0;

    for (const group of byProject.values()) {
        if (group.length > maxCount) maxCount = group.length;
        let cx = 0;
        let cy = 0;
        for (const n of group) {
            cx += n.x;
            cy += n.y;
        }
        cx /= Math.max(group.length, 1);
        cy /= Math.max(group.length, 1);

        for (const n of group) {
            const d = Math.hypot(n.x - cx, n.y - cy) + 76;
            if (d > maxSpread) maxSpread = d;
        }
    }

    const byCount = 190 + Math.sqrt(Math.max(maxCount, 1)) * 42;
    return Math.max(210, Math.min(460, Math.max(byCount, maxSpread)));
}

/**
 * Строит плотно прилегающие соты одинакового размера для каждого проекта.
 */
export function buildUniformHoneycombSpaces(
    nodes: GraphNode[],
    projects: Project[]
): HexSpace[] {
    const projectMap = new Map(projects.map((p) => [p.id, p]));
    const nodesByProject = new Map<string, GraphNode[]>();

    for (const node of nodes) {
        if (!node.projectId) continue;
        const list = nodesByProject.get(node.projectId) ?? [];
        list.push(node);
        nodesByProject.set(node.projectId, list);
    }

    const projectIds = Array.from(nodesByProject.keys()).sort((a, b) => {
        const titleA = projectMap.get(a)?.title ?? a;
        const titleB = projectMap.get(b)?.title ?? b;
        return titleA.localeCompare(titleB, 'ru');
    });

    if (projectIds.length === 0) return [];

    const radius = computeUniformHoneycombRadius(nodes);
    const coords = generateHexSpiralCoords(projectIds.length);

    return projectIds.map((projectId, idx) => {
        const { q, r } = coords[idx];
        const center = axialToWorld(q, r, radius);
        const groupNodes = nodesByProject.get(projectId) ?? [];
        const noteCount = groupNodes.filter((n) => n.kind === 'note').length;
        const folderCount = groupNodes.filter((n) => n.kind === 'folder').length;
        const project = projectMap.get(projectId);
        const title = project?.title ?? groupNodes[0]?.projectName ?? 'Проект';

        return {
            id: projectId,
            kind: 'project',
            title,
            color: getProjectColor(projectId),
            q,
            r,
            cx: center.x,
            cy: center.y,
            radius,
            vertices: getHexagonVertices(center.x, center.y, radius),
            noteCount,
            folderCount,
        };
    });
}

export function buildProjectSpaces(
    nodes: GraphNode[],
    projects: Project[],
    padding: number = 40
): SpaceBox[] {
    const hexSpaces = buildUniformHoneycombSpaces(nodes, projects);
    return hexSpaces.map((hex) => {
        const halfW = hex.radius * 0.866 - padding * 0.25;
        const halfH = hex.radius * 0.75 - padding * 0.25;
        return {
            id: hex.id,
            kind: 'project',
            title: hex.title,
            color: hex.color,
            x: hex.cx - halfW,
            y: hex.cy - halfH,
            width: halfW * 2,
            height: halfH * 2,
            noteCount: hex.noteCount,
            folderCount: hex.folderCount,
        };
    });
}