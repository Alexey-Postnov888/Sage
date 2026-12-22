import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type MouseEvent,
    type RefObject,
} from 'react';
import { Minus, Plus } from 'lucide-react';
import { ContextMenu, type MenuItem } from '../common/ContextMenu';
import type {
    GraphData,
    GraphEdge,
    GraphNode,
    GraphPathResult,
    GraphPositionsMap,
    GraphSettings,
} from '../../types/graph';
import { buildFolderClusterHulls, distanceToSegment } from '../../utils/graphGeometry';
import { GraphEdgePopover } from './GraphEdgePopover';
import {
    computeGraphBounds,
    getNodeRadius,
    MIN_SIMULATION_ALPHA,
    stepGraphSimulation,
} from './graphPhysics';

type StringSet = Set<string>;

interface GraphCanvasProps {
    data: GraphData;
    settings: GraphSettings;
    activeNoteId: string | null;
    searchQuery: string;
    positionsCacheRef: RefObject<GraphPositionsMap>;
    fitSignal: number;
    focusSignal: number;
    focusFolderId?: string | null;
    focusFolderSignal?: number;
    highlightedFolderIds?: StringSet | null;
    selectedNodeIds?: StringSet;
    pathResult?: GraphPathResult | null;
    pathStartNoteId?: string | null;
    isSavingLink?: boolean;
    onSelectNode: (noteId: string) => void;
    onOpenNoteInEditor: (noteId: string) => void;
    onToggleSelectNode?: (noteId: string) => void;
    onClearSelection?: () => void;
    onSelectFolder?: (folderId: string | null) => void;
    onToggleFolderCollapse?: (folderId: string) => void;
    onShiftCreateLink?: (sourceNoteId: string, targetNoteId: string) => void;
    onDeleteEdge?: (edge: GraphEdge) => Promise<boolean> | boolean | void;
    onUpdateEdgeLabel?: (
        edge: GraphEdge,
        label: string | null
    ) => Promise<boolean> | boolean | void;
    onOpenLinkModal?: (noteId: string) => void;
    onUnlinkAllForNote?: (noteId: string) => void;
    onTogglePinNode?: (nodeId: string) => void;
    onStartPathFrom?: (noteId: string) => void;
    onCompletePathTo?: (noteId: string) => void;
}

interface Camera {
    x: number;
    y: number;
    zoom: number;
}

interface HoveredInfo {
    id: string;
    kind: 'note' | 'folder';
    title: string;
    folderName: string;
    incomingCount: number;
    outgoingCount: number;
    childCount: number;
    isCollapsed?: boolean;
    isPinned?: boolean;
}

interface NodeContextMenuState {
    nodeId: string;
    x: number;
    y: number;
}

interface EdgePopoverState {
    edgeId: string;
    x: number;
    y: number;
}

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 3.5;

function hexToRgba(hex: string, alpha: number): string {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) {
        return `rgba(148, 163, 184, ${alpha})`;
    }
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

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

function drawFolderGlyph(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string
) {
    const w = size * 1.15;
    const h = size * 0.82;
    const left = x - w / 2;
    const top = y - h / 2 + size * 0.08;

    ctx.beginPath();
    ctx.moveTo(left, top + h * 0.15);
    ctx.lineTo(left, top - h * 0.15);
    ctx.lineTo(left + w * 0.42, top - h * 0.15);
    ctx.lineTo(left + w * 0.54, top + h * 0.06);
    ctx.lineTo(left + w, top + h * 0.06);
    ctx.lineTo(left + w, top + h);
    ctx.lineTo(left, top + h);
    ctx.closePath();

    ctx.fillStyle = color;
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
                                focusFolderId = null,
                                focusFolderSignal = 0,
                                highlightedFolderIds = null,
                                selectedNodeIds,
                                pathResult = null,
                                pathStartNoteId = null,
                                isSavingLink = false,
                                onSelectNode,
                                onOpenNoteInEditor,
                                onToggleSelectNode,
                                onClearSelection,
                                onSelectFolder,
                                onToggleFolderCollapse,
                                onShiftCreateLink,
                                onDeleteEdge,
                                onUpdateEdgeLabel,
                                onOpenLinkModal,
                                onUnlinkAllForNote,
                                onTogglePinNode,
                                onStartPathFrom,
                                onCompletePathTo,
                            }: GraphCanvasProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const nodesRef = useRef<GraphNode[]>(data.nodes);
    const edgesRef = useRef<GraphEdge[]>(data.edges);
    const settingsRef = useRef(settings);
    const activeIdRef = useRef(activeNoteId);
    const searchRef = useRef(searchQuery.trim().toLowerCase());
    const highlightedFoldersRef = useRef<StringSet | null>(highlightedFolderIds);
    const selectedNodeIdsRef = useRef<StringSet>(selectedNodeIds ?? new Set());
    const pathResultRef = useRef<GraphPathResult | null>(pathResult);
    const pathStartRef = useRef<string | null>(pathStartNoteId);

    const alphaRef = useRef(1);
    const cameraRef = useRef<Camera>({ x: 0, y: 0, zoom: 1 });
    const targetCameraRef = useRef<Camera | null>(null);

    const hoveredIdRef = useRef<string | null>(null);
    const hoveredEdgeIdRef = useRef<string | null>(null);
    const selectedEdgeIdRef = useRef<string | null>(null);
    const draggedIdRef = useRef<string | null>(null);
    const linkingFromIdRef = useRef<string | null>(null);
    const linkingTargetIdRef = useRef<string | null>(null);
    const linkingCursorWorldRef = useRef({ x: 0, y: 0 });
    const isPanningRef = useRef(false);
    const panStartRef = useRef({ x: 0, y: 0 });
    const pointerDownPosRef = useRef({ x: 0, y: 0 });

    const [hoveredInfo, setHoveredInfo] = useState<HoveredInfo | null>(null);
    const [isShiftLinking, setIsShiftLinking] = useState(false);
    const [cursorMode, setCursorMode] = useState<'grab' | 'grabbing' | 'pointer' | 'crosshair'>(
        'grab'
    );
    const [nodeMenu, setNodeMenu] = useState<NodeContextMenuState | null>(null);
    const [edgePopover, setEdgePopover] = useState<EdgePopoverState | null>(null);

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
            prev.centerForce !== settings.centerForce ||
            prev.showFolderNodes !== settings.showFolderNodes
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
        highlightedFoldersRef.current = highlightedFolderIds;
    }, [highlightedFolderIds]);

    useEffect(() => {
        selectedNodeIdsRef.current = selectedNodeIds ?? new Set();
    }, [selectedNodeIds]);

    useEffect(() => {
        pathResultRef.current = pathResult;
    }, [pathResult]);

    useEffect(() => {
        pathStartRef.current = pathStartNoteId;
    }, [pathStartNoteId]);

    useEffect(() => {
        selectedEdgeIdRef.current = edgePopover?.edgeId ?? null;
    }, [edgePopover]);

    // Вместить весь граф в экран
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

    // Плавный фокус на активной заметке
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

    // Плавный фокус на выбранной папке
    useEffect(() => {
        if (focusFolderSignal === 0 || !focusFolderId) return;
        const canvas = canvasRef.current;
        if (!canvas) return;

        const folderNodes = nodesRef.current.filter(
            (n) => n.folderId === focusFolderId || highlightedFoldersRef.current?.has(n.folderId ?? '')
        );
        const bounds = computeGraphBounds(folderNodes);
        if (!bounds) return;

        const padding = 96;
        const availW = Math.max(canvas.clientWidth - padding * 2, 120);
        const availH = Math.max(canvas.clientHeight - padding * 2, 120);
        const zoom = Math.min(
            1.45,
            Math.max(0.45, Math.min(availW / bounds.width, availH / bounds.height))
        );

        targetCameraRef.current = {
            x: -bounds.centerX * zoom,
            y: -bounds.centerY * zoom,
            zoom,
        };
    }, [focusFolderSignal, focusFolderId]);

    // Непассивный wheel-листенер для зума к курсору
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

    // Главный цикл симуляции и рендера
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
            const folderHighlightSet = highlightedFoldersRef.current;
            const hasFolderHighlight = Boolean(folderHighlightSet && folderHighlightSet.size > 0);
            const selectedMultiSet = selectedNodeIdsRef.current;
            const activePath = pathResultRef.current;
            const pathNodeSet = activePath ? new Set(activePath.nodeIds) : null;
            const pathEdgeSet = activePath ? new Set(activePath.edgeIds) : null;
            const pathStartId = pathStartRef.current;

            const highlightId =
                !hasFolderHighlight && !activePath
                    ? hoveredIdRef.current ?? activeIdRef.current
                    : hoveredIdRef.current;

            const neighbors = new Set<string>();
            if (highlightId) {
                neighbors.add(highlightId);
                for (const e of edges) {
                    if (e.source === highlightId) neighbors.add(e.target);
                    if (e.target === highlightId) neighbors.add(e.source);
                }
            }

            const query = searchRef.current;

            // Фон и точечная сетка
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

            // 1. Полупрозрачные облака-кластеры вокруг папок
            if (cfg.showFolderClusters && nodes.length > 0) {
                const clusters = buildFolderClusterHulls(nodes, 34);
                for (const cluster of clusters) {
                    const isClusterFocused =
                        hasFolderHighlight && folderHighlightSet!.has(cluster.folderId);
                    const isClusterDimmed =
                        (hasFolderHighlight && !isClusterFocused) || Boolean(activePath);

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
                        isClusterFocused ? 0.14 : isClusterDimmed ? 0.025 : 0.065
                    );
                    ctx.fill();

                    ctx.lineWidth = (isClusterFocused ? 1.8 : 1) / cam.zoom;
                    ctx.strokeStyle = hexToRgba(
                        cluster.color,
                        isClusterFocused ? 0.55 : isClusterDimmed ? 0.07 : 0.22
                    );
                    ctx.setLineDash([6 / cam.zoom, 4 / cam.zoom]);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    if (cam.zoom >= 0.42 && !isClusterDimmed) {
                        const labelSize = Math.max(9.5, Math.min(12, 10.5 / Math.sqrt(cam.zoom)));
                        ctx.font = `600 ${labelSize}px system-ui, -apple-system, sans-serif`;
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'bottom';
                        ctx.fillStyle = hexToRgba(
                            cluster.color,
                            isClusterFocused ? 0.95 : 0.65
                        );
                        const caption =
                            cluster.nodeCount > 0
                                ? `${cluster.folderName} (${cluster.nodeCount})`
                                : cluster.folderName;
                        ctx.fillText(caption, cluster.labelX, cluster.labelY);
                    }
                }
            }

            // 2. Рёбра
            for (const edge of edges) {
                const a = nodeMap.get(edge.source);
                const b = nodeMap.get(edge.target);
                if (!a || !b) continue;

                const isHierarchy = edge.kind === 'hierarchy';
                const isPathEdge = Boolean(pathEdgeSet?.has(edge.id));
                const isHoveredEdge = edge.id === hoveredEdgeIdRef.current;
                const isSelectedEdge = edge.id === selectedEdgeIdRef.current;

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
                    highlightId !== null &&
                    (edge.source === highlightId || edge.target === highlightId);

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
                    ((Boolean(activePath) && !isPathEdge) ||
                        (hasFolderHighlight && !inHighlightedFolder) ||
                        (!hasFolderHighlight &&
                            !activePath &&
                            highlightId !== null &&
                            !isNodeHighlighted));

                let strokeColor: string;
                if (isPathEdge) {
                    strokeColor = 'rgba(52, 211, 153, 0.96)';
                } else if (isHierarchy) {
                    strokeColor = isDimmed
                        ? 'rgba(148, 163, 184, 0.04)'
                        : hexToRgba(a.color, isHighlighted ? 0.48 : 0.22);
                } else if (isSelectedEdge || isHoveredEdge) {
                    strokeColor = 'rgba(251, 191, 36, 0.95)';
                } else if (isHighlighted) {
                    strokeColor =
                        edge.origin === 'wikilink'
                            ? 'rgba(192, 132, 252, 0.92)'
                            : edge.origin === 'both'
                                ? 'rgba(129, 140, 248, 0.95)'
                                : 'rgba(96, 165, 250, 0.92)';
                } else if (isDimmed) {
                    strokeColor = 'rgba(148, 163, 184, 0.07)';
                } else {
                    strokeColor =
                        edge.origin === 'wikilink'
                            ? 'rgba(167, 139, 250, 0.36)'
                            : edge.origin === 'both'
                                ? 'rgba(129, 140, 248, 0.44)'
                                : 'rgba(96, 165, 250, 0.38)';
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
                                ? 1.0
                                : isHighlighted
                                    ? 2.1
                                    : 1.2) / cam.zoom;

                if (isHierarchy) {
                    ctx.setLineDash([2.5 / cam.zoom, 3.5 / cam.zoom]);
                } else if (edge.origin === 'wikilink') {
                    ctx.setLineDash([4.5 / cam.zoom, 3 / cam.zoom]);
                } else {
                    ctx.setLineDash([]);
                }
                ctx.stroke();
                ctx.setLineDash([]);

                if (!isHierarchy && cfg.showArrows && !isDimmed && cam.zoom >= 0.45) {
                    const arrowSize =
                        (isHighlighted || isPathEdge ? 7.5 : 5.5) / Math.max(cam.zoom, 0.75);
                    ctx.fillStyle = strokeColor;
                    drawArrowHead(ctx, a.x, a.y, b.x, b.y, getNodeRadius(b), arrowSize);
                    if (edge.isBidirectional) {
                        drawArrowHead(ctx, b.x, b.y, a.x, a.y, getNodeRadius(a), arrowSize);
                    }
                }

                // Подпись связи посередине ребра
                if (
                    !isHierarchy &&
                    edge.label &&
                    cfg.showEdgeLabels &&
                    !isDimmed &&
                    (cam.zoom >= 0.65 || isHighlighted || isHoveredEdge || isSelectedEdge)
                ) {
                    const midX = (a.x + b.x) / 2;
                    const midY = (a.y + b.y) / 2;
                    const fontSize = Math.max(9, Math.min(11, 10 / Math.sqrt(cam.zoom)));
                    ctx.font = `500 ${fontSize}px system-ui, -apple-system, sans-serif`;
                    const text =
                        edge.label.length > 22 ? `${edge.label.slice(0, 21)}…` : edge.label;
                    const textWidth = ctx.measureText(text).width;
                    const padX = 5 / cam.zoom;
                    const padY = 2.5 / cam.zoom;
                    const boxW = textWidth + padX * 2;
                    const boxH = fontSize + padY * 2;

                    ctx.fillStyle = 'rgba(17, 17, 21, 0.9)';
                    ctx.strokeStyle = strokeColor;
                    ctx.lineWidth = 0.8 / cam.zoom;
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

            // 3. Линия интерактивного Shift-связывания
            if (linkingFromIdRef.current) {
                const fromNode = nodeMap.get(linkingFromIdRef.current);
                if (fromNode) {
                    const targetNode = linkingTargetIdRef.current
                        ? nodeMap.get(linkingTargetIdRef.current)
                        : null;
                    const endX = targetNode ? targetNode.x : linkingCursorWorldRef.current.x;
                    const endY = targetNode ? targetNode.y : linkingCursorWorldRef.current.y;

                    ctx.beginPath();
                    ctx.moveTo(fromNode.x, fromNode.y);
                    ctx.lineTo(endX, endY);
                    ctx.strokeStyle = targetNode
                        ? 'rgba(52, 211, 153, 0.95)'
                        : 'rgba(96, 165, 250, 0.9)';
                    ctx.lineWidth = 2.2 / cam.zoom;
                    ctx.setLineDash([6 / cam.zoom, 4 / cam.zoom]);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    if (targetNode) {
                        ctx.beginPath();
                        ctx.arc(
                            targetNode.x,
                            targetNode.y,
                            getNodeRadius(targetNode) + 5 / cam.zoom,
                            0,
                            Math.PI * 2
                        );
                        ctx.strokeStyle = '#34d399';
                        ctx.lineWidth = 2 / cam.zoom;
                        ctx.stroke();
                    }
                }
            }

            // 4. Узлы (заметки и узлы-папки)
            for (const node of nodes) {
                const radius = getNodeRadius(node);
                const isFolder = node.kind === 'folder';
                const isActive = node.id === activeIdRef.current;
                const isHovered = node.id === hoveredIdRef.current;
                const isMultiSelected = selectedMultiSet.has(node.id);
                const isOnPath = Boolean(pathNodeSet?.has(node.id));
                const isPathOrigin = node.id === pathStartId;
                const inHighlightedFolder =
                    hasFolderHighlight &&
                    node.folderId !== null &&
                    folderHighlightSet!.has(node.folderId);

                const isNeighbor = neighbors.has(node.id);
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
                    ((Boolean(activePath) && !isOnPath) ||
                        (hasFolderHighlight && !inHighlightedFolder) ||
                        (!hasFolderHighlight &&
                            !activePath &&
                            highlightId !== null &&
                            !isNeighbor));

                // Ореол подсветки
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
                    ctx.arc(node.x, node.y, radius + 5.5 / cam.zoom, 0, Math.PI * 2);
                    ctx.fillStyle = matchesSearch
                        ? 'rgba(251, 191, 36, 0.24)'
                        : isOnPath || isPathOrigin
                            ? 'rgba(52, 211, 153, 0.24)'
                            : isMultiSelected
                                ? 'rgba(192, 132, 252, 0.26)'
                                : inHighlightedFolder
                                    ? hexToRgba(node.color, 0.22)
                                    : isActive
                                        ? 'rgba(96, 165, 250, 0.24)'
                                        : 'rgba(147, 197, 253, 0.16)';
                    ctx.fill();
                }

                // Тело узла
                ctx.beginPath();
                ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);

                if (isFolder) {
                    ctx.fillStyle = isDimmed ? '#1c1f26' : '#1b1d24';
                    ctx.fill();
                    ctx.lineWidth = (node.isCollapsed ? 2.6 : 2) / cam.zoom;
                    ctx.strokeStyle = isDimmed
                        ? '#323744'
                        : matchesSearch
                            ? '#fbbf24'
                            : node.color;
                    ctx.stroke();

                    // Внутри свёрнутой папки — число заметок, внутри развёрнутой — иконка папки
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
                            radius * 0.72,
                            isDimmed ? '#475569' : node.color
                        );
                    }
                } else {
                    if (matchesSearch) {
                        ctx.fillStyle = '#fbbf24';
                    } else if (isOnPath || isPathOrigin) {
                        ctx.fillStyle = '#34d399';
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

                    if (isActive || isHovered || matchesSearch || isOnPath || isPathOrigin) {
                        ctx.lineWidth = 2 / cam.zoom;
                        ctx.strokeStyle = matchesSearch
                            ? '#fef08a'
                            : isOnPath || isPathOrigin
                                ? '#a7f3d0'
                                : '#f8fafc';
                        ctx.stroke();
                    }
                }

                // Кольцо мультивыбора (Ctrl + клик)
                if (isMultiSelected) {
                    ctx.beginPath();
                    ctx.arc(node.x, node.y, radius + 3.2 / cam.zoom, 0, Math.PI * 2);
                    ctx.lineWidth = 2 / cam.zoom;
                    ctx.strokeStyle = '#c084fc';
                    ctx.stroke();
                }

                // Индикатор закреплённого узла (Pin)
                if (node.isPinned && !isDimmed) {
                    const pinX = node.x + radius * 0.75;
                    const pinY = node.y - radius * 0.75;
                    ctx.beginPath();
                    ctx.arc(pinX, pinY, 3 / Math.max(cam.zoom, 0.75), 0, Math.PI * 2);
                    ctx.fillStyle = '#fbbf24';
                    ctx.fill();
                }

                // Подпись узла
                const shouldDrawLabel =
                    isHovered ||
                    isActive ||
                    matchesSearch ||
                    isMultiSelected ||
                    isOnPath ||
                    isPathOrigin ||
                    inHighlightedFolder ||
                    (isFolder && !isDimmed && cam.zoom >= 0.35) ||
                    (cfg.showLabels &&
                        !isDimmed &&
                        (cam.zoom >= 0.65 || (cam.zoom >= 0.42 && node.degree >= 3)));

                if (shouldDrawLabel) {
                    const baseFont = isFolder ? 12 : 11.5;
                    const fontSize = Math.max(10, Math.min(13.5, baseFont / Math.sqrt(cam.zoom)));
                    ctx.font = `${isFolder || isActive || isHovered || isMultiSelected ? '600 ' : '500 '}${fontSize}px system-ui, -apple-system, sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'top';

                    const labelY = node.y + radius + 5 / cam.zoom;
                    const rawTitle =
                        isFolder && node.isCollapsed
                            ? `${node.title} (${node.childCount})`
                            : node.title;
                    const displayTitle =
                        rawTitle.length > 34 ? `${rawTitle.slice(0, 33)}…` : rawTitle;

                    ctx.lineWidth = 3 / cam.zoom;
                    ctx.strokeStyle = 'rgba(17, 17, 19, 0.9)';
                    ctx.strokeText(displayTitle, node.x, labelY);

                    ctx.fillStyle = matchesSearch
                        ? '#fde68a'
                        : isOnPath || isPathOrigin
                            ? '#a7f3d0'
                            : isMultiSelected
                                ? '#e9d5ff'
                                : isActive || isHovered || isFolder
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
            const hitRadius = getNodeRadius(node) + hitPad;
            const dx = world.x - node.x;
            const dy = world.y - node.y;
            if (dx * dx + dy * dy <= hitRadius * hitRadius) {
                return node;
            }
        }
        return null;
    };

    const findEdgeAt = (clientX: number, clientY: number): GraphEdge | null => {
        const world = screenToWorld(clientX, clientY);
        const nodeMap = new Map(nodesRef.current.map((n) => [n.id, n]));
        const threshold = 7 / Math.max(cameraRef.current.zoom, 0.45);

        let closest: GraphEdge | null = null;
        let closestDist = threshold;

        for (const edge of edgesRef.current) {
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
    };

    const handleMouseDown = (e: MouseEvent<HTMLCanvasElement>) => {
        if (e.button !== 0) return;
        setNodeMenu(null);
        targetCameraRef.current = null;
        pointerDownPosRef.current = { x: e.clientX, y: e.clientY };

        const hit = findNodeAt(e.clientX, e.clientY);

        // Shift + ЛКМ на узле-заметке: начинаем тянуть линию для создания связи
        if (hit && hit.kind === 'note' && e.shiftKey && onShiftCreateLink) {
            setEdgePopover(null);
            linkingFromIdRef.current = hit.id;
            linkingTargetIdRef.current = null;
            linkingCursorWorldRef.current = screenToWorld(e.clientX, e.clientY);
            setIsShiftLinking(true);
            setCursorMode('crosshair');
            return;
        }

        if (hit) {
            setEdgePopover(null);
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
        if (linkingFromIdRef.current) {
            linkingCursorWorldRef.current = screenToWorld(e.clientX, e.clientY);
            const target = findNodeAt(e.clientX, e.clientY);
            linkingTargetIdRef.current =
                target && target.kind === 'note' && target.id !== linkingFromIdRef.current
                    ? target.id
                    : null;
            return;
        }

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
        const nextNodeId = hit?.id ?? null;

        if (hoveredIdRef.current !== nextNodeId) {
            hoveredIdRef.current = nextNodeId;
            setHoveredInfo(
                hit
                    ? {
                        id: hit.id,
                        kind: hit.kind,
                        title: hit.title,
                        folderName: hit.folderName,
                        incomingCount: hit.incomingCount,
                        outgoingCount: hit.outgoingCount,
                        childCount: hit.childCount,
                        isCollapsed: hit.isCollapsed,
                        isPinned: hit.isPinned,
                    }
                    : null
            );
        }

        if (hit) {
            hoveredEdgeIdRef.current = null;
            setCursorMode(e.shiftKey && hit.kind === 'note' ? 'crosshair' : 'pointer');
            return;
        }

        const hitEdge = findEdgeAt(e.clientX, e.clientY);
        hoveredEdgeIdRef.current = hitEdge?.id ?? null;
        setCursorMode(hitEdge ? 'pointer' : 'grab');
    };

    const handleMouseUp = (e: MouseEvent<HTMLCanvasElement>) => {
        if (linkingFromIdRef.current) {
            const sourceId = linkingFromIdRef.current;
            const target = findNodeAt(e.clientX, e.clientY);
            if (target && target.kind === 'note' && target.id !== sourceId) {
                onShiftCreateLink?.(sourceId, target.id);
            }
            linkingFromIdRef.current = null;
            linkingTargetIdRef.current = null;
            setIsShiftLinking(false);
            setCursorMode('grab');
            return;
        }

        const moved = Math.hypot(
            e.clientX - pointerDownPosRef.current.x,
            e.clientY - pointerDownPosRef.current.y
        );

        if (draggedIdRef.current && moved < 6) {
            const clickedNode = nodesRef.current.find((n) => n.id === draggedIdRef.current);
            if (clickedNode) {
                if (clickedNode.kind === 'folder') {
                    onSelectFolder?.(clickedNode.entityId);
                } else if ((e.ctrlKey || e.metaKey) && onToggleSelectNode) {
                    onToggleSelectNode(clickedNode.id);
                } else if (pathStartRef.current && onCompletePathTo) {
                    onCompletePathTo(clickedNode.id);
                } else {
                    onSelectNode(clickedNode.id);
                }
            }
        } else if (!draggedIdRef.current && moved < 6) {
            const hitEdge = findEdgeAt(e.clientX, e.clientY);
            if (hitEdge && containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect();
                const popoverW = 296;
                const popoverH = 190;
                const rawX = e.clientX - rect.left + 10;
                const rawY = e.clientY - rect.top + 10;
                const clampedX = Math.max(12, Math.min(rect.width - popoverW, rawX));
                const clampedY = Math.max(12, Math.min(rect.height - popoverH, rawY));
                setEdgePopover({ edgeId: hitEdge.id, x: clampedX, y: clampedY });
            } else {
                setEdgePopover(null);
                onClearSelection?.();
            }
        }

        draggedIdRef.current = null;
        isPanningRef.current = false;
        setCursorMode(
            hoveredIdRef.current || hoveredEdgeIdRef.current ? 'pointer' : 'grab'
        );
    };

    const handleDoubleClick = (e: MouseEvent<HTMLCanvasElement>) => {
        const hit = findNodeAt(e.clientX, e.clientY);
        if (!hit) return;

        if (hit.kind === 'folder') {
            onToggleFolderCollapse?.(hit.entityId);
        } else {
            onOpenNoteInEditor(hit.id);
        }
    };

    const handleContextMenu = (e: MouseEvent<HTMLCanvasElement>) => {
        const hit = findNodeAt(e.clientX, e.clientY);
        if (!hit) return;

        e.preventDefault();
        e.stopPropagation();
        setEdgePopover(null);
        setNodeMenu({ nodeId: hit.id, x: e.clientX, y: e.clientY });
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

    const activeEdgeForPopover = useMemo(() => {
        if (!edgePopover) return null;
        return data.edges.find((e) => e.id === edgePopover.edgeId) ?? null;
    }, [edgePopover, data.edges]);

    const nodeTitleMap = useMemo(
        () => new Map(data.nodes.map((n) => [n.id, n.title])),
        [data.nodes]
    );

    const contextMenuItems = useMemo((): MenuItem[] => {
        if (!nodeMenu) return [];
        const node = data.nodes.find((n) => n.id === nodeMenu.nodeId);
        if (!node) return [];

        if (node.kind === 'folder') {
            const items: MenuItem[] = [];
            if (onToggleFolderCollapse) {
                items.push({
                    label: node.isCollapsed ? 'Развернуть папку' : 'Свернуть папку',
                    onClick: () => onToggleFolderCollapse(node.entityId),
                });
            }
            if (onSelectFolder) {
                items.push({
                    label: 'Подсветить заметки папки',
                    onClick: () => onSelectFolder(node.entityId),
                });
            }
            if (onTogglePinNode) {
                items.push({ label: '---', onClick: () => {} });
                items.push({
                    label: node.isPinned ? 'Открепить узел' : 'Закрепить узел (Pin)',
                    onClick: () => onTogglePinNode(node.id),
                });
            }
            return items;
        }

        const isSelected = Boolean(selectedNodeIds?.has(node.id));
        const items: MenuItem[] = [
            {
                label: 'Открыть заметку',
                onClick: () => onOpenNoteInEditor(node.id),
            },
        ];

        if (onOpenLinkModal) {
            items.push({
                label: 'Связать с заметками…',
                onClick: () => onOpenLinkModal(node.id),
            });
        }

        if (onStartPathFrom) {
            items.push({
                label: 'Найти путь отсюда…',
                onClick: () => onStartPathFrom(node.id),
            });
        }

        if (onToggleSelectNode) {
            items.push({
                label: isSelected ? 'Убрать из выборки' : 'Добавить в выборку',
                shortcut: 'Ctrl+Клик',
                onClick: () => onToggleSelectNode(node.id),
            });
        }

        if (onTogglePinNode) {
            items.push({ label: '---', onClick: () => {} });
            items.push({
                label: node.isPinned ? 'Открепить узел' : 'Закрепить узел (Pin)',
                onClick: () => onTogglePinNode(node.id),
            });
        }

        if (onUnlinkAllForNote) {
            items.push({ label: '---', onClick: () => {} });
            items.push({
                label: 'Отвязать все связи',
                onClick: () => onUnlinkAllForNote(node.id),
                danger: true,
            });
        }

        return items;
    }, [
        nodeMenu,
        data.nodes,
        selectedNodeIds,
        onOpenNoteInEditor,
        onOpenLinkModal,
        onStartPathFrom,
        onToggleSelectNode,
        onTogglePinNode,
        onUnlinkAllForNote,
        onToggleFolderCollapse,
        onSelectFolder,
    ]);

    const cursorClass =
        cursorMode === 'crosshair'
            ? 'cursor-crosshair'
            : cursorMode === 'pointer'
                ? 'cursor-pointer'
                : cursorMode === 'grabbing'
                    ? 'cursor-grabbing'
                    : 'cursor-grab';

    return (
        <div
            ref={containerRef}
            className="relative w-full h-full overflow-hidden bg-[#111113] select-none"
        >
            <canvas
                ref={canvasRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onDoubleClick={handleDoubleClick}
                onContextMenu={handleContextMenu}
                onMouseLeave={() => {
                    draggedIdRef.current = null;
                    linkingFromIdRef.current = null;
                    linkingTargetIdRef.current = null;
                    setIsShiftLinking(false);
                    isPanningRef.current = false;
                    hoveredIdRef.current = null;
                    hoveredEdgeIdRef.current = null;
                    setHoveredInfo(null);
                    setCursorMode('grab');
                }}
                className={`block w-full h-full ${cursorClass}`}
            />

            {/* Подсказка при активном Shift-связывании */}
            {isShiftLinking && (
                <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-full bg-blue-600/25 border border-blue-400/50 text-blue-200 text-xs shadow-lg backdrop-blur-sm">
                    Отпустите на другой заметке, чтобы создать связь
                </div>
            )}

            {/* Кнопки масштаба в правом нижнем углу */}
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

            {/* Подсказка при наведении на узел */}
            {hoveredInfo && !isShiftLinking && (
                <div className="pointer-events-none absolute bottom-3 left-3 max-w-xs bg-[#1a1a1c]/95 border border-[#303036] rounded-md px-3 py-2 shadow-xl space-y-0.5">
                    <div className="text-xs font-medium text-gray-100 truncate">
                        {hoveredInfo.kind === 'folder' ? `Папка: ${hoveredInfo.title}` : hoveredInfo.title}
                    </div>
                    {hoveredInfo.kind === 'folder' ? (
                        <>
                            <div className="text-[11px] text-gray-500">
                                Заметок: {hoveredInfo.childCount}
                                {hoveredInfo.isCollapsed ? ' (свёрнута)' : ''}
                            </div>
                            <div className="text-[10px] text-gray-600">
                                Клик — подсветить · Двойной клик —{' '}
                                {hoveredInfo.isCollapsed ? 'развернуть' : 'свернуть'}
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="text-[11px] text-gray-500 truncate">
                                {hoveredInfo.folderName} · исх. {hoveredInfo.outgoingCount} · вх.{' '}
                                {hoveredInfo.incomingCount}
                            </div>
                            <div className="text-[10px] text-gray-600">
                                Shift+тянуть — связать · Ctrl+клик — выбрать · ПКМ — меню
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* Поповер редактирования/отвязывания ребра */}
            {edgePopover && activeEdgeForPopover && (
                <GraphEdgePopover
                    edge={activeEdgeForPopover}
                    sourceTitle={nodeTitleMap.get(activeEdgeForPopover.source) ?? 'Заметка'}
                    targetTitle={nodeTitleMap.get(activeEdgeForPopover.target) ?? 'Заметка'}
                    x={edgePopover.x}
                    y={edgePopover.y}
                    isSaving={isSavingLink}
                    onClose={() => setEdgePopover(null)}
                    onDelete={onDeleteEdge}
                    onSaveLabel={onUpdateEdgeLabel}
                    onOpenSourceNote={onOpenNoteInEditor}
                />
            )}

            {/* ПКМ-меню узла прямо на холсте */}
            {nodeMenu && contextMenuItems.length > 0 && (
                <ContextMenu
                    x={nodeMenu.x}
                    y={nodeMenu.y}
                    items={contextMenuItems}
                    onClose={() => setNodeMenu(null)}
                />
            )}
        </div>
    );
}