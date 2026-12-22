import {
    useEffect,
    useRef,
    useState,
    type MouseEvent,
    type RefObject,
} from 'react';
import { Minus, Plus } from 'lucide-react';
import type {
    GraphData,
    GraphNode,
    GraphNodePosition,
    GraphSettings,
} from '../../types/graph';
import {
    computeGraphBounds,
    getNodeRadius,
    MIN_SIMULATION_ALPHA,
    stepGraphSimulation,
} from './graphPhysics';

type GraphPositionsMap = Map<string, GraphNodePosition>;

interface GraphCanvasProps {
    data: GraphData;
    settings: GraphSettings;
    activeNoteId: string | null;
    searchQuery: string;
    positionsCacheRef: RefObject<GraphPositionsMap>;
    fitSignal: number;
    focusSignal: number;
    onSelectNode: (noteId: string) => void;
    onOpenNoteInEditor: (noteId: string) => void;
}

interface Camera {
    x: number;
    y: number;
    zoom: number;
}

interface HoveredInfo {
    id: string;
    title: string;
    folderName: string;
    incomingCount: number;
    outgoingCount: number;
}

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 3.5;

function drawArrowHead(
    ctx: CanvasRenderingContext2D,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    targetRadius: number,
    size: number
) {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const dist = Math.hypot(dx, dy);
    if (dist < targetRadius + size + 2) return;

    const ux = dx / dist;
    const uy = dy / dist;

    const tipX = toX - ux * (targetRadius + 3);
    const tipY = toY - uy * (targetRadius + 3);

    const angle = Math.atan2(uy, ux);
    const wingAngle = Math.PI / 6;

    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(
        tipX - size * Math.cos(angle - wingAngle),
        tipY - size * Math.sin(angle - wingAngle)
    );
    ctx.lineTo(
        tipX - size * Math.cos(angle + wingAngle),
        tipY - size * Math.sin(angle + wingAngle)
    );
    ctx.closePath();
    ctx.fill();
}

export function GraphCanvas({
                                data,
                                settings,
                                activeNoteId,
                                searchQuery,
                                positionsCacheRef,
                                fitSignal,
                                focusSignal,
                                onSelectNode,
                                onOpenNoteInEditor,
                            }: GraphCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const nodesRef = useRef<GraphNode[]>(data.nodes);
    const edgesRef = useRef(data.edges);
    const settingsRef = useRef(settings);
    const activeIdRef = useRef(activeNoteId);
    const searchRef = useRef(searchQuery.trim().toLowerCase());

    const alphaRef = useRef(1);
    const cameraRef = useRef<Camera>({ x: 0, y: 0, zoom: 1 });
    const targetCameraRef = useRef<Camera | null>(null);

    const hoveredIdRef = useRef<string | null>(null);
    const draggedIdRef = useRef<string | null>(null);
    const isPanningRef = useRef(false);
    const panStartRef = useRef({ x: 0, y: 0 });
    const pointerDownPosRef = useRef({ x: 0, y: 0 });

    const [hoveredInfo, setHoveredInfo] = useState<HoveredInfo | null>(null);
    const [cursorMode, setCursorMode] = useState<'grab' | 'grabbing' | 'pointer'>('grab');

    useEffect(() => {
        nodesRef.current = data.nodes;
        edgesRef.current = data.edges;
        alphaRef.current = Math.max(alphaRef.current, 0.7);
    }, [data]);

    useEffect(() => {
        const prev = settingsRef.current;
        settingsRef.current = settings;
        if (
            prev.repulsion !== settings.repulsion ||
            prev.linkDistance !== settings.linkDistance ||
            prev.centerForce !== settings.centerForce
        ) {
            alphaRef.current = Math.max(alphaRef.current, 0.65);
        }
    }, [settings]);

    useEffect(() => {
        activeIdRef.current = activeNoteId;
    }, [activeNoteId]);

    useEffect(() => {
        searchRef.current = searchQuery.trim().toLowerCase();
    }, [searchQuery]);

    useEffect(() => {
        if (fitSignal === 0) return;
        const canvas = canvasRef.current;
        const bounds = computeGraphBounds(nodesRef.current);
        if (!canvas || !bounds) {
            targetCameraRef.current = { x: 0, y: 0, zoom: 1 };
            return;
        }

        const padding = 72;
        const availW = Math.max(canvas.clientWidth - padding * 2, 100);
        const availH = Math.max(canvas.clientHeight - padding * 2, 100);
        const zoom = Math.min(
            1.6,
            Math.max(MIN_ZOOM, Math.min(availW / bounds.width, availH / bounds.height))
        );

        targetCameraRef.current = {
            x: -bounds.centerX * zoom,
            y: -bounds.centerY * zoom,
            zoom,
        };
    }, [fitSignal]);

    useEffect(() => {
        if (focusSignal === 0 || !activeNoteId) return;
        const target = nodesRef.current.find((n) => n.id === activeNoteId);
        if (!target) return;

        const nextZoom = Math.max(cameraRef.current.zoom, 1.15);
        targetCameraRef.current = {
            x: -target.x * nextZoom,
            y: -target.y * nextZoom,
            zoom: nextZoom,
        };
    }, [focusSignal, activeNoteId]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const handleWheel = (e: WheelEvent) => {
            e.preventDefault();
            targetCameraRef.current = null;

            const rect = canvas.getBoundingClientRect();
            const sx = e.clientX - rect.left - rect.width / 2;
            const sy = e.clientY - rect.top - rect.height / 2;

            const cam = cameraRef.current;
            const factor = e.deltaY < 0 ? 1.12 : 0.89;
            const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, cam.zoom * factor));
            const ratio = nextZoom / cam.zoom;

            cam.x = sx - (sx - cam.x) * ratio;
            cam.y = sy - (sy - cam.y) * ratio;
            cam.zoom = nextZoom;
        };

        canvas.addEventListener('wheel', handleWheel, { passive: false });
        return () => canvas.removeEventListener('wheel', handleWheel);
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let rafId = 0;

        const resize = () => {
            const parent = canvas.parentElement;
            if (!parent) return;
            const dpr = window.devicePixelRatio || 1;
            const width = parent.clientWidth;
            const height = parent.clientHeight;
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        resize();
        const observer = new ResizeObserver(resize);
        if (canvas.parentElement) observer.observe(canvas.parentElement);

        const render = () => {
            const width = canvas.clientWidth;
            const height = canvas.clientHeight;
            const nodes = nodesRef.current;
            const edges = edgesRef.current;
            const cfg = settingsRef.current;
            const cam = cameraRef.current;

            if (targetCameraRef.current) {
                const target = targetCameraRef.current;
                const lerp = 0.16;
                cam.x += (target.x - cam.x) * lerp;
                cam.y += (target.y - cam.y) * lerp;
                cam.zoom += (target.zoom - cam.zoom) * lerp;

                if (
                    Math.abs(target.x - cam.x) < 0.5 &&
                    Math.abs(target.y - cam.y) < 0.5 &&
                    Math.abs(target.zoom - cam.zoom) < 0.004
                ) {
                    cam.x = target.x;
                    cam.y = target.y;
                    cam.zoom = target.zoom;
                    targetCameraRef.current = null;
                }
            }

            const stepped = stepGraphSimulation(
                nodes,
                edges,
                cfg,
                draggedIdRef.current,
                alphaRef.current
            );

            if (stepped) {
                if (!draggedIdRef.current) {
                    alphaRef.current =
                        alphaRef.current > MIN_SIMULATION_ALPHA ? alphaRef.current * 0.986 : 0;
                }
                for (const node of nodes) {
                    positionsCacheRef.current.set(node.id, {
                        x: node.x,
                        y: node.y,
                        vx: node.vx,
                        vy: node.vy,
                    });
                }
            }

            const nodeMap = new Map(nodes.map((n) => [n.id, n]));
            const highlightId = hoveredIdRef.current ?? activeIdRef.current;
            const neighbors = new Set<string>();
            if (highlightId) {
                neighbors.add(highlightId);
                for (const e of edges) {
                    if (e.source === highlightId) neighbors.add(e.target);
                    if (e.target === highlightId) neighbors.add(e.source);
                }
            }

            const query = searchRef.current;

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

            for (const edge of edges) {
                const a = nodeMap.get(edge.source);
                const b = nodeMap.get(edge.target);
                if (!a || !b) continue;

                const isHighlighted =
                    highlightId !== null &&
                    (edge.source === highlightId || edge.target === highlightId);
                const isDimmed = highlightId !== null && !isHighlighted;

                let strokeColor: string;
                if (isHighlighted) {
                    strokeColor =
                        edge.origin === 'wikilink'
                            ? 'rgba(192, 132, 252, 0.92)'
                            : edge.origin === 'both'
                                ? 'rgba(129, 140, 248, 0.95)'
                                : 'rgba(96, 165, 250, 0.92)';
                } else if (isDimmed) {
                    strokeColor = 'rgba(148, 163, 184, 0.08)';
                } else {
                    strokeColor =
                        edge.origin === 'wikilink'
                            ? 'rgba(167, 139, 250, 0.34)'
                            : edge.origin === 'both'
                                ? 'rgba(129, 140, 248, 0.42)'
                                : 'rgba(96, 165, 250, 0.36)';
                }

                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = (isHighlighted ? 2.1 : 1.15) / cam.zoom;
                if (edge.origin === 'wikilink') {
                    ctx.setLineDash([4 / cam.zoom, 3 / cam.zoom]);
                } else {
                    ctx.setLineDash([]);
                }
                ctx.stroke();
                ctx.setLineDash([]);

                if (cfg.showArrows && !isDimmed && cam.zoom >= 0.45) {
                    const arrowSize = (isHighlighted ? 7.5 : 5.5) / Math.max(cam.zoom, 0.75);
                    ctx.fillStyle = strokeColor;
                    drawArrowHead(
                        ctx,
                        a.x,
                        a.y,
                        b.x,
                        b.y,
                        getNodeRadius(b.degree),
                        arrowSize
                    );
                    if (edge.isBidirectional) {
                        drawArrowHead(
                            ctx,
                            b.x,
                            b.y,
                            a.x,
                            a.y,
                            getNodeRadius(a.degree),
                            arrowSize
                        );
                    }
                }
            }

            for (const node of nodes) {
                const radius = getNodeRadius(node.degree);
                const isActive = node.id === activeIdRef.current;
                const isHovered = node.id === hoveredIdRef.current;
                const isNeighbor = neighbors.has(node.id);
                const isDimmed = highlightId !== null && !isNeighbor;
                const matchesSearch =
                    query.length > 0 &&
                    (node.title.toLowerCase().includes(query) ||
                        node.folderName.toLowerCase().includes(query));

                if (isActive || isHovered || matchesSearch) {
                    ctx.beginPath();
                    ctx.arc(node.x, node.y, radius + 5 / cam.zoom, 0, Math.PI * 2);
                    ctx.fillStyle = matchesSearch
                        ? 'rgba(251, 191, 36, 0.22)'
                        : isActive
                            ? 'rgba(96, 165, 250, 0.22)'
                            : 'rgba(147, 197, 253, 0.16)';
                    ctx.fill();
                }

                ctx.beginPath();
                ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);

                if (matchesSearch) {
                    ctx.fillStyle = '#fbbf24';
                } else if (isActive) {
                    ctx.fillStyle = '#60a5fa';
                } else if (isDimmed) {
                    ctx.fillStyle = '#2b2f3a';
                } else if (node.degree === 0 && !cfg.colorByFolder) {
                    ctx.fillStyle = '#64748b';
                } else {
                    ctx.fillStyle = node.color;
                }
                ctx.fill();

                if (isActive || isHovered || matchesSearch) {
                    ctx.lineWidth = 2 / cam.zoom;
                    ctx.strokeStyle = matchesSearch ? '#fef08a' : '#f8fafc';
                    ctx.stroke();
                }

                const shouldDrawLabel =
                    isHovered ||
                    isActive ||
                    matchesSearch ||
                    (cfg.showLabels &&
                        !isDimmed &&
                        (cam.zoom >= 0.65 || (cam.zoom >= 0.42 && node.degree >= 3)));

                if (shouldDrawLabel) {
                    const fontSize = Math.max(10, Math.min(13, 11.5 / Math.sqrt(cam.zoom)));
                    ctx.font = `${isActive || isHovered ? '600 ' : '500 '}${fontSize}px system-ui, -apple-system, sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'top';

                    const labelY = node.y + radius + 5 / cam.zoom;
                    const displayTitle =
                        node.title.length > 34 ? `${node.title.slice(0, 33)}…` : node.title;

                    ctx.lineWidth = 3 / cam.zoom;
                    ctx.strokeStyle = 'rgba(17, 17, 19, 0.88)';
                    ctx.strokeText(displayTitle, node.x, labelY);

                    ctx.fillStyle = matchesSearch
                        ? '#fde68a'
                        : isActive || isHovered
                            ? '#f8fafc'
                            : 'rgba(226, 232, 240, 0.88)';
                    ctx.fillText(displayTitle, node.x, labelY);
                }
            }

            ctx.restore();
            rafId = window.requestAnimationFrame(render);
        };

        rafId = window.requestAnimationFrame(render);

        return () => {
            window.cancelAnimationFrame(rafId);
            observer.disconnect();
        };
    }, [positionsCacheRef]);

    const screenToWorld = (clientX: number, clientY: number) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        const sx = clientX - rect.left;
        const sy = clientY - rect.top;
        const cam = cameraRef.current;

        return {
            x: (sx - rect.width / 2 - cam.x) / cam.zoom,
            y: (sy - rect.height / 2 - cam.y) / cam.zoom,
        };
    };

    const findNodeAt = (clientX: number, clientY: number): GraphNode | null => {
        const world = screenToWorld(clientX, clientY);
        const nodes = nodesRef.current;
        const hitPad = 6 / Math.max(cameraRef.current.zoom, 0.5);

        for (let i = nodes.length - 1; i >= 0; i--) {
            const node = nodes[i];
            const hitRadius = getNodeRadius(node.degree) + hitPad;
            const dx = world.x - node.x;
            const dy = world.y - node.y;
            if (dx * dx + dy * dy <= hitRadius * hitRadius) {
                return node;
            }
        }
        return null;
    };

    const handleMouseDown = (e: MouseEvent<HTMLCanvasElement>) => {
        if (e.button !== 0) return;
        targetCameraRef.current = null;
        pointerDownPosRef.current = { x: e.clientX, y: e.clientY };

        const hit = findNodeAt(e.clientX, e.clientY);
        if (hit) {
            draggedIdRef.current = hit.id;
            alphaRef.current = Math.max(alphaRef.current, 0.35);
            setCursorMode('grabbing');
        } else {
            isPanningRef.current = true;
            panStartRef.current = {
                x: e.clientX - cameraRef.current.x,
                y: e.clientY - cameraRef.current.y,
            };
            setCursorMode('grabbing');
        }
    };

    const handleMouseMove = (e: MouseEvent<HTMLCanvasElement>) => {
        if (draggedIdRef.current) {
            const world = screenToWorld(e.clientX, e.clientY);
            const node = nodesRef.current.find((n) => n.id === draggedIdRef.current);
            if (node) {
                node.x = world.x;
                node.y = world.y;
                node.vx = 0;
                node.vy = 0;
                positionsCacheRef.current.set(node.id, {
                    x: node.x,
                    y: node.y,
                    vx: 0,
                    vy: 0,
                });
            }
            return;
        }

        if (isPanningRef.current) {
            cameraRef.current.x = e.clientX - panStartRef.current.x;
            cameraRef.current.y = e.clientY - panStartRef.current.y;
            return;
        }

        const hit = findNodeAt(e.clientX, e.clientY);
        const nextId = hit?.id ?? null;

        if (hoveredIdRef.current !== nextId) {
            hoveredIdRef.current = nextId;
            setCursorMode(hit ? 'pointer' : 'grab');
            setHoveredInfo(
                hit
                    ? {
                        id: hit.id,
                        title: hit.title,
                        folderName: hit.folderName,
                        incomingCount: hit.incomingCount,
                        outgoingCount: hit.outgoingCount,
                    }
                    : null
            );
        }
    };

    const handleMouseUp = (e: MouseEvent<HTMLCanvasElement>) => {
        const moved = Math.hypot(
            e.clientX - pointerDownPosRef.current.x,
            e.clientY - pointerDownPosRef.current.y
        );

        if (draggedIdRef.current && moved < 6) {
            onSelectNode(draggedIdRef.current);
        }

        draggedIdRef.current = null;
        isPanningRef.current = false;
        setCursorMode(hoveredIdRef.current ? 'pointer' : 'grab');
    };

    const handleDoubleClick = (e: MouseEvent<HTMLCanvasElement>) => {
        const hit = findNodeAt(e.clientX, e.clientY);
        if (hit) {
            onOpenNoteInEditor(hit.id);
        }
    };

    const adjustZoom = (factor: number) => {
        const cam = cameraRef.current;
        const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, cam.zoom * factor));
        const ratio = nextZoom / cam.zoom;
        targetCameraRef.current = {
            x: cam.x * ratio,
            y: cam.y * ratio,
            zoom: nextZoom,
        };
    };

    const cursorClass =
        cursorMode === 'pointer'
            ? 'cursor-pointer'
            : cursorMode === 'grabbing'
                ? 'cursor-grabbing'
                : 'cursor-grab';

    return (
        <div className="relative w-full h-full overflow-hidden bg-[#111113] select-none">
            <canvas
                ref={canvasRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onDoubleClick={handleDoubleClick}
                onMouseLeave={() => {
                    draggedIdRef.current = null;
                    isPanningRef.current = false;
                    hoveredIdRef.current = null;
                    setHoveredInfo(null);
                    setCursorMode('grab');
                }}
                className={`block w-full h-full ${cursorClass}`}
            />

            <div className="absolute bottom-3 right-3 flex flex-col gap-1 bg-[#1a1a1c]/90 border border-[#2c2c30] rounded-md p-1 shadow-lg">
                <button
                    type="button"
                    onClick={() => adjustZoom(1.25)}
                    title="Приблизить"
                    className="p-1.5 rounded text-gray-400 hover:text-gray-100 hover:bg-[#2a2a2e] transition-colors"
                >
                    <Plus size={14} />
                </button>
                <button
                    type="button"
                    onClick={() => adjustZoom(0.8)}
                    title="Отдалить"
                    className="p-1.5 rounded text-gray-400 hover:text-gray-100 hover:bg-[#2a2a2e] transition-colors"
                >
                    <Minus size={14} />
                </button>
            </div>

            {hoveredInfo && (
                <div className="pointer-events-none absolute bottom-3 left-3 max-w-xs bg-[#1a1a1c]/95 border border-[#303036] rounded-md px-3 py-2 shadow-xl space-y-0.5">
                    <div className="text-xs font-medium text-gray-100 truncate">
                        {hoveredInfo.title}
                    </div>
                    <div className="text-[11px] text-gray-500 truncate">
                        {hoveredInfo.folderName} · исх. {hoveredInfo.outgoingCount} · вх.{' '}
                        {hoveredInfo.incomingCount}
                    </div>
                    <div className="text-[10px] text-gray-600">
                        Клик — выбрать · Двойной клик — открыть заметку
                    </div>
                </div>
            )}
        </div>
    );
}