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
import type { Project } from '../../types';
import type {
    GraphData,
    GraphEdge,
    GraphNode,
    GraphPathResult,
    GraphPositionsMap,
    GraphSettings,
} from '../../types/graph';
import {
    buildProjectSpaces,
    buildUniformHoneycombSpaces,
} from '../../utils/graphGeometry';
import { computeGraphBounds, getNodeRadius } from './graphPhysics';
import { GraphEdgePopover } from './GraphEdgePopover';
import {
    findEdgeAt,
    findNodeAt,
    screenToWorld,
    type CameraState,
} from './canvas/graphCanvasHitTest';
import { renderGraphFrame } from './canvas/renderGraphFrame';

type StringSet = Set<string>;

interface GraphCanvasProps {
    data: GraphData;
    projects?: Project[];
    workspaceId?: string | null;
    workspaceTitle?: string;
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
    onCreateProject?: () => void;
    onCreateNoteInSpace?: (projectId: string, folderId: string | null, label: string) => void;
    onCreateFolderInSpace?: (projectId: string, parentFolderId: string | null, label: string) => void;
    onCreateNoteInNode?: (node: GraphNode) => void;
    onCreateFolderInNode?: (node: GraphNode) => void;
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

interface HoveredInfo {
    id: string;
    kind: 'note' | 'folder';
    title: string;
    folderName: string;
    projectName?: string;
    depth?: number;
    incomingCount: number;
    outgoingCount: number;
    childCount: number;
    isCollapsed?: boolean;
    isPinned?: boolean;
}

type CanvasContextMenuState =
    | { kind: 'node'; nodeId: string; x: number; y: number }
    | { kind: 'space'; projectId: string; projectTitle: string; x: number; y: number }
    | { kind: 'empty'; x: number; y: number };

interface EdgePopoverState {
    edgeId: string;
    x: number;
    y: number;
}

const MIN_ZOOM = 0.16;
const MAX_ZOOM = 3.5;

function pointInPolygon(px: number, py: number, poly: Array<{ x: number; y: number }>): boolean {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i].x;
        const yi = poly[i].y;
        const xj = poly[j].x;
        const yj = poly[j].y;
        const intersect =
            yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi || 1) + xi;
        if (intersect) inside = !inside;
    }
    return inside;
}

export function GraphCanvas({
                                data,
                                projects = [],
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
                                onCreateProject,
                                onCreateNoteInSpace,
                                onCreateFolderInSpace,
                                onCreateNoteInNode,
                                onCreateFolderInNode,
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
    const projectsRef = useRef<Project[]>(projects);
    const settingsRef = useRef(settings);
    const activeIdRef = useRef(activeNoteId);
    const searchRef = useRef(searchQuery.trim().toLowerCase());
    const highlightedFoldersRef = useRef<StringSet | null>(highlightedFolderIds);
    const selectedNodeIdsRef = useRef<StringSet>(selectedNodeIds ?? new Set());
    const pathResultRef = useRef<GraphPathResult | null>(pathResult);
    const pathStartRef = useRef<string | null>(pathStartNoteId);

    const alphaRef = useRef(1);
    const cameraRef = useRef<CameraState>({ x: 0, y: 0, zoom: 1 });
    const targetCameraRef = useRef<CameraState | null>(null);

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
    const [contextMenu, setContextMenu] = useState<CanvasContextMenuState | null>(null);
    const [edgePopover, setEdgePopover] = useState<EdgePopoverState | null>(null);

    useEffect(() => {
        nodesRef.current = data.nodes;
        edgesRef.current = data.edges;
        alphaRef.current = Math.max(alphaRef.current, 0.7);
    }, [data]);

    useEffect(() => {
        projectsRef.current = projects;
    }, [projects]);

    useEffect(() => {
        const prev = settingsRef.current;
        settingsRef.current = settings;
        if (
            prev.repulsion !== settings.repulsion ||
            prev.linkDistance !== settings.linkDistance ||
            prev.centerForce !== settings.centerForce ||
            prev.showFolderNodes !== settings.showFolderNodes ||
            prev.scope !== settings.scope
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

    useEffect(() => {
        if (fitSignal === 0) return;
        const canvas = canvasRef.current;
        const bounds = computeGraphBounds(nodesRef.current);
        if (!canvas || !bounds) {
            targetCameraRef.current = { x: 0, y: 0, zoom: 1 };
            return;
        }

        const padding = 88;
        const availW = Math.max(canvas.clientWidth - padding * 2, 100);
        const availH = Math.max(canvas.clientHeight - padding * 2, 100);
        const zoom = Math.min(
            1.45,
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
        if (focusFolderSignal === 0 || !focusFolderId) return;
        const canvas = canvasRef.current;
        if (!canvas) return;

        const folderNodes = nodesRef.current.filter(
            (n) =>
                n.folderId === focusFolderId ||
                highlightedFoldersRef.current?.has(n.folderId ?? '')
        );
        const bounds = computeGraphBounds(folderNodes);
        if (!bounds) return;

        const padding = 104;
        const availW = Math.max(canvas.clientWidth - padding * 2, 120);
        const availH = Math.max(canvas.clientHeight - padding * 2, 120);
        const zoom = Math.min(
            1.4,
            Math.max(0.4, Math.min(availW / bounds.width, availH / bounds.height))
        );

        targetCameraRef.current = {
            x: -bounds.centerX * zoom,
            y: -bounds.centerY * zoom,
            zoom,
        };
    }, [focusFolderSignal, focusFolderId]);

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
            const res = renderGraphFrame({
                ctx,
                width: canvas.clientWidth,
                height: canvas.clientHeight,
                nodes: nodesRef.current,
                edges: edgesRef.current,
                projects: projectsRef.current,
                cfg: settingsRef.current,
                cam: cameraRef.current,
                targetCamera: targetCameraRef.current,
                draggedId: draggedIdRef.current,
                alpha: alphaRef.current,
                positionsCache: positionsCacheRef.current,
                activeNoteId: activeIdRef.current,
                query: searchRef.current,
                folderHighlightSet: highlightedFoldersRef.current,
                selectedMultiSet: selectedNodeIdsRef.current,
                activePath: pathResultRef.current,
                pathStartId: pathStartRef.current,
                hoverId: hoveredIdRef.current,
                hoveredEdgeId: hoveredEdgeIdRef.current,
                selectedEdgeId: selectedEdgeIdRef.current,
                linkingFromId: linkingFromIdRef.current,
                linkingTargetId: linkingTargetIdRef.current,
                linkingCursorWorld: linkingCursorWorldRef.current,
            });

            alphaRef.current = res.nextAlpha;
            targetCameraRef.current = res.nextTargetCamera;
            rafId = window.requestAnimationFrame(render);
        };

        rafId = window.requestAnimationFrame(render);
        return () => {
            window.cancelAnimationFrame(rafId);
            observer.disconnect();
        };
    }, [positionsCacheRef]);

    const findSpaceAt = (clientX: number, clientY: number) => {
        const cfg = settingsRef.current;
        if (!cfg.showSpaces || cfg.scope !== 'workspace' || nodesRef.current.length === 0) {
            return null;
        }
        const world = screenToWorld(canvasRef.current, cameraRef.current, clientX, clientY);

        if (cfg.spaceShape === 'rect') {
            const boxes = buildProjectSpaces(nodesRef.current, projectsRef.current, 60);
            const hit = boxes.find(
                (b) =>
                    world.x >= b.x &&
                    world.x <= b.x + b.width &&
                    world.y >= b.y &&
                    world.y <= b.y + b.height
            );
            return hit ? { projectId: hit.id, title: hit.title } : null;
        }

        const hexes = buildUniformHoneycombSpaces(nodesRef.current, projectsRef.current);
        const hit = hexes.find((h) => pointInPolygon(world.x, world.y, h.vertices));
        return hit ? { projectId: hit.id, title: hit.title } : null;
    };

    const handleMouseDown = (e: MouseEvent<HTMLCanvasElement>) => {
        if (e.button !== 0) return;
        setContextMenu(null);
        targetCameraRef.current = null;
        pointerDownPosRef.current = { x: e.clientX, y: e.clientY };

        const hit = findNodeAt(
            canvasRef.current,
            cameraRef.current,
            nodesRef.current,
            e.clientX,
            e.clientY
        );

        if (hit && hit.kind === 'note' && e.shiftKey && onShiftCreateLink) {
            setEdgePopover(null);
            linkingFromIdRef.current = hit.id;
            linkingTargetIdRef.current = null;
            linkingCursorWorldRef.current = screenToWorld(
                canvasRef.current,
                cameraRef.current,
                e.clientX,
                e.clientY
            );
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
            linkingCursorWorldRef.current = screenToWorld(
                canvasRef.current,
                cameraRef.current,
                e.clientX,
                e.clientY
            );
            const target = findNodeAt(
                canvasRef.current,
                cameraRef.current,
                nodesRef.current,
                e.clientX,
                e.clientY
            );
            linkingTargetIdRef.current =
                target && target.kind === 'note' && target.id !== linkingFromIdRef.current
                    ? target.id
                    : null;
            return;
        }

        if (draggedIdRef.current) {
            const world = screenToWorld(
                canvasRef.current,
                cameraRef.current,
                e.clientX,
                e.clientY
            );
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

        const hit = findNodeAt(
            canvasRef.current,
            cameraRef.current,
            nodesRef.current,
            e.clientX,
            e.clientY
        );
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
                        projectName: hit.projectName,
                        depth: hit.depth,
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

        const hitEdge = findEdgeAt(
            canvasRef.current,
            cameraRef.current,
            nodesRef.current,
            edgesRef.current,
            e.clientX,
            e.clientY
        );
        hoveredEdgeIdRef.current = hitEdge?.id ?? null;
        setCursorMode(hitEdge ? 'pointer' : 'grab');
    };

    const handleMouseUp = (e: MouseEvent<HTMLCanvasElement>) => {
        if (linkingFromIdRef.current) {
            const sourceId = linkingFromIdRef.current;
            const target = findNodeAt(
                canvasRef.current,
                cameraRef.current,
                nodesRef.current,
                e.clientX,
                e.clientY
            );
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
            const hitEdge = findEdgeAt(
                canvasRef.current,
                cameraRef.current,
                nodesRef.current,
                edgesRef.current,
                e.clientX,
                e.clientY
            );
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
        const hit = findNodeAt(
            canvasRef.current,
            cameraRef.current,
            nodesRef.current,
            e.clientX,
            e.clientY
        );
        if (!hit) return;

        if (hit.kind === 'folder') {
            onToggleFolderCollapse?.(hit.entityId);
        } else {
            onOpenNoteInEditor(hit.id);
        }
    };

    const handleContextMenu = (e: MouseEvent<HTMLCanvasElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setEdgePopover(null);

        const hitNode = findNodeAt(
            canvasRef.current,
            cameraRef.current,
            nodesRef.current,
            e.clientX,
            e.clientY
        );
        if (hitNode) {
            setContextMenu({ kind: 'node', nodeId: hitNode.id, x: e.clientX, y: e.clientY });
            return;
        }

        const hitSpace = findSpaceAt(e.clientX, e.clientY);
        if (hitSpace) {
            setContextMenu({
                kind: 'space',
                projectId: hitSpace.projectId,
                projectTitle: hitSpace.title,
                x: e.clientX,
                y: e.clientY,
            });
            return;
        }

        setContextMenu({ kind: 'empty', x: e.clientX, y: e.clientY });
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
        if (!contextMenu) return [];

        if (contextMenu.kind === 'space') {
            const items: MenuItem[] = [];
            if (onCreateNoteInSpace) {
                items.push({
                    label: `Новая заметка в «${contextMenu.projectTitle}»`,
                    onClick: () =>
                        onCreateNoteInSpace(contextMenu.projectId, null, contextMenu.projectTitle),
                });
            }
            if (onCreateFolderInSpace) {
                items.push({
                    label: `Новая папка в «${contextMenu.projectTitle}»`,
                    onClick: () =>
                        onCreateFolderInSpace(contextMenu.projectId, null, contextMenu.projectTitle),
                });
            }
            if (onCreateProject) {
                items.push({ label: '---', onClick: () => {} });
                items.push({
                    label: 'Новый проект',
                    onClick: () => onCreateProject(),
                });
            }
            return items;
        }

        if (contextMenu.kind === 'empty') {
            const items: MenuItem[] = [];
            if (settings.scope === 'workspace') {
                items.push({
                    label: 'В воркспейсе заметки создаются в проекте',
                    disabled: true,
                    onClick: () => {},
                });
                if (onCreateProject) {
                    items.push({
                        label: 'Новый проект',
                        onClick: () => onCreateProject(),
                    });
                }
                return items;
            }

            if (onCreateNoteInNode) {
                items.push({
                    label: 'Новая заметка здесь',
                    onClick: () =>
                        onCreateNoteInNode({
                            id: '',
                            kind: 'note',
                            entityId: '',
                            projectId: projects[0]?.id ?? '',
                            title: '',
                            folderId: null,
                            folderName: '',
                            color: '',
                            degree: 0,
                            incomingCount: 0,
                            outgoingCount: 0,
                            childCount: 0,
                            x: 0,
                            y: 0,
                            vx: 0,
                            vy: 0,
                        }),
                });
            }
            if (onCreateFolderInNode) {
                items.push({
                    label: 'Новая папка здесь',
                    onClick: () =>
                        onCreateFolderInNode({
                            id: '',
                            kind: 'folder',
                            entityId: '',
                            projectId: projects[0]?.id ?? '',
                            title: '',
                            folderId: null,
                            folderName: '',
                            color: '',
                            degree: 0,
                            incomingCount: 0,
                            outgoingCount: 0,
                            childCount: 0,
                            x: 0,
                            y: 0,
                            vx: 0,
                            vy: 0,
                        }),
                });
            }
            if (onCreateProject) {
                items.push({ label: '---', onClick: () => {} });
                items.push({
                    label: 'Новый проект',
                    onClick: () => onCreateProject(),
                });
            }
            return items;
        }

        const node = data.nodes.find((n) => n.id === contextMenu.nodeId);
        if (!node) return [];

        if (node.kind === 'folder') {
            const items: MenuItem[] = [];
            if (onCreateNoteInNode) {
                items.push({ label: 'Новая заметка здесь', onClick: () => onCreateNoteInNode(node) });
            }
            if (onCreateFolderInNode) {
                items.push({
                    label: 'Новая подпапка здесь',
                    onClick: () => onCreateFolderInNode(node),
                });
            }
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
            { label: 'Открыть заметку', onClick: () => onOpenNoteInEditor(node.id) },
        ];

        if (onOpenLinkModal) {
            items.push({ label: 'Связать с заметками…', onClick: () => onOpenLinkModal(node.id) });
        }
        if (onStartPathFrom) {
            items.push({ label: 'Найти путь отсюда…', onClick: () => onStartPathFrom(node.id) });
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
        contextMenu,
        data.nodes,
        projects,
        settings.scope,
        selectedNodeIds,
        onCreateProject,
        onCreateNoteInSpace,
        onCreateFolderInSpace,
        onOpenNoteInEditor,
        onCreateNoteInNode,
        onCreateFolderInNode,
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

            {isShiftLinking && (
                <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-full bg-blue-600/25 border border-blue-400/50 text-blue-200 text-xs shadow-lg backdrop-blur-sm">
                    Отпустите на другой заметке, чтобы создать связь
                </div>
            )}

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

            {hoveredInfo && !isShiftLinking && (
                <div className="pointer-events-none absolute bottom-3 left-3 max-w-xs bg-[#1a1a1c]/95 border border-[#303036] rounded-md px-3 py-2 shadow-xl space-y-0.5">
                    <div className="text-xs font-medium text-gray-100 truncate">
                        {hoveredInfo.kind === 'folder'
                            ? `${(hoveredInfo.depth ?? 0) > 0 ? 'Подпапка' : 'Папка'}: ${hoveredInfo.title}`
                            : hoveredInfo.title}
                    </div>
                    {hoveredInfo.kind === 'folder' ? (
                        <>
                            <div className="text-[11px] text-gray-500 truncate">
                                {hoveredInfo.projectName ? `${hoveredInfo.projectName} · ` : ''}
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

            {contextMenu && contextMenuItems.length > 0 && (
                <ContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    items={contextMenuItems}
                    onClose={() => setContextMenu(null)}
                />
            )}
        </div>
    );
}