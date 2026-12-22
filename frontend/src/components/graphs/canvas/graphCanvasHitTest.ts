import type { GraphEdge, GraphNode } from '../../../types/graph';
import { distanceToSegment } from '../../../utils/graphGeometry';
import { getNodeRadius } from '../graphPhysics';

export interface CameraState {
    x: number;
    y: number;
    zoom: number;
}

export function screenToWorld(
    canvas: HTMLCanvasElement | null,
    camera: CameraState,
    clientX: number,
    clientY: number
) {
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;

    return {
        x: (sx - rect.width / 2 - camera.x) / camera.zoom,
        y: (sy - rect.height / 2 - camera.y) / camera.zoom,
    };
}

export function findNodeAt(
    canvas: HTMLCanvasElement | null,
    camera: CameraState,
    nodes: GraphNode[],
    clientX: number,
    clientY: number
): GraphNode | null {
    const world = screenToWorld(canvas, camera, clientX, clientY);
    const hitPad = 6 / Math.max(camera.zoom, 0.5);

    for (let i = nodes.length - 1; i >= 0; i--) {
        const node = nodes[i];
        const hitRadius = getNodeRadius(node) + hitPad;
        const dx = world.x - node.x;
        const dy = world.y - node.y;
        if (dx * dx + dy * dy <= hitRadius * hitRadius) {
            return node;
        }
    }
    return null;
}

export function findEdgeAt(
    canvas: HTMLCanvasElement | null,
    camera: CameraState,
    nodes: GraphNode[],
    edges: GraphEdge[],
    clientX: number,
    clientY: number
): GraphEdge | null {
    const world = screenToWorld(canvas, camera, clientX, clientY);
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const threshold = 7 / Math.max(camera.zoom, 0.45);

    let closest: GraphEdge | null = null;
    let closestDist = threshold;

    for (const edge of edges) {
        if (edge.kind !== 'note-link') continue;
        const a = nodeMap.get(edge.source);
        const b = nodeMap.get(edge.target);
        if (!a || !b) continue;

        const dist = distanceToSegment(world.x, world.y, a.x, a.y, b.x, b.y);
        if (dist < closestDist) {
            closestDist = dist;
            closest = edge;
        }
    }

    return closest;
}