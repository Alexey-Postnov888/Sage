import type { GraphNode } from '../types/graph';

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

function cross(o: Point2D, a: Point2D, b: Point2D): number {
    return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

/**
 * Алгоритм Эндрю (monotone chain) для построения выпуклой оболочки за O(n log n).
 */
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

/**
 * Расширяет многоугольник от его центроида на заданный отступ padding.
 */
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

    // Полуокружность вокруг точки b
    const baseAngleB = Math.atan2(ny, nx);
    for (let i = 0; i <= steps; i++) {
        const angle = baseAngleB - (Math.PI * i) / steps;
        pts.push({
            x: b.x + Math.cos(angle) * padding,
            y: b.y + Math.sin(angle) * padding,
        });
    }

    // Полуокружность вокруг точки a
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

/**
 * Расстояние от точки (px, py) до отрезка AB — используется для клика и наведения на линии связей.
 */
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

/**
 * Строит облака-кластеры для папок, у которых есть минимум 2 видимых узла на графе.
 */
export function buildFolderClusterHulls(
    nodes: GraphNode[],
    padding: number = 34
): FolderClusterHull[] {
    const groups = new Map<string, GraphNode[]>();

    for (const node of nodes) {
        if (!node.folderId) continue;
        const list = groups.get(node.folderId) ?? [];
        list.push(node);
        groups.set(node.folderId, list);
    }

    const clusters: FolderClusterHull[] = [];

    for (const [folderId, groupNodes] of groups.entries()) {
        // Облако рисуем, если в папке минимум 2 узла (например, папка + заметка или 2+ заметки)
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

        const folderNode = groupNodes.find((n) => n.kind === 'folder');
        const noteCount = groupNodes.filter((n) => n.kind === 'note').length;

        clusters.push({
            folderId,
            folderName: folderNode?.title ?? groupNodes[0].folderName,
            color: groupNodes[0].color,
            nodeCount: folderNode?.isCollapsed ? folderNode.childCount : noteCount,
            points: hullPoints,
            centerX: cx,
            centerY: cy,
            labelX: cx,
            labelY: minY - 6,
        });
    }

    return clusters;
}