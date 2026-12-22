import type { GraphEdge, GraphNode, GraphSettings } from '../../types/graph';

export const MIN_SIMULATION_ALPHA = 0.004;

export function getNodeRadius(degree: number): number {
    return Math.min(18, 5.5 + Math.sqrt(Math.max(degree, 0)) * 3.1);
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

    // 1. Отталкивание между узлами + мягкое разведение при наложении радиусов
    const maxPairChecks = 300_000;
    const totalPairs = (nodes.length * (nodes.length - 1)) / 2;
    const stride = totalPairs > maxPairChecks ? Math.ceil(totalPairs / maxPairChecks) : 1;

    let pairCounter = 0;
    for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const radiusA = getNodeRadius(a.degree);

        for (let j = i + 1; j < nodes.length; j++) {
            pairCounter++;
            if (stride > 1 && pairCounter % stride !== 0) continue;

            const b = nodes[j];
            const radiusB = getNodeRadius(b.degree);

            let dx = b.x - a.x;
            let dy = b.y - a.y;

            if (dx === 0 && dy === 0) {
                dx = (i - j) * 0.1 + 0.05;
                dy = 0.05;
            }

            const distSq = dx * dx + dy * dy + 25;
            const dist = Math.sqrt(distSq);

            let force = (settings.repulsion * stride) / distSq;

            const minSpacing = radiusA + radiusB + 14;
            if (dist < minSpacing) {
                force += (minSpacing - dist) * 0.18;
            }

            const ux = dx / dist;
            const uy = dy / dist;

            forcesX[i] -= ux * force;
            forcesY[i] -= uy * force;
            forcesX[j] += ux * force;
            forcesY[j] += uy * force;
        }
    }

    // 2. Притяжение по рёбрам (закон Гука)
    const springStrength = 0.04;
    for (const edge of edges) {
        const i = indexById.get(edge.source);
        const j = indexById.get(edge.target);
        if (i === undefined || j === undefined) continue;

        const a = nodes[i];
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
        const targetDist = settings.linkDistance + (a.degree + b.degree) * 1.8;
        const diff = dist - targetDist;

        const fx = (dx / dist) * diff * springStrength;
        const fy = (dy / dist) * diff * springStrength;

        forcesX[i] += fx;
        forcesY[i] += fy;
        forcesX[j] -= fx;
        forcesY[j] -= fy;
    }

    // 3. Центрирование и интегрирование скоростей с затуханием
    const damping = 0.82;
    const maxSpeed = 16;

    for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        if (node.id === draggedNodeId || node.isPinned) continue;

        // Одиночные заметки тянутся к центру чуть слабее, образуя аккуратное внешнее кольцо
        const gravity = node.degree === 0 ? settings.centerForce * 0.55 : settings.centerForce;
        forcesX[i] -= node.x * gravity;
        forcesY[i] -= node.y * gravity;

        node.vx = (node.vx + forcesX[i] * effectiveAlpha) * damping;
        node.vy = (node.vy + forcesY[i] * effectiveAlpha) * damping;

        const speed = Math.hypot(node.vx, node.vy);
        if (speed > maxSpeed) {
            node.vx = (node.vx / speed) * maxSpeed;
            node.vy = (node.vy / speed) * maxSpeed;
        }

        node.x += node.vx;
        node.y += node.vy;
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
        const r = getNodeRadius(node.degree) + 18;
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