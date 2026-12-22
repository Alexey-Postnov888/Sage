import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckSquare, Link2, Network, Route, X } from 'lucide-react';
import type { NoteLinkDto } from '../../api/commands';
import type { Folder, Note } from '../../types';
import {
    DEFAULT_GRAPH_SETTINGS,
    type GraphEdge,
    type GraphPositionsMap,
    type GraphSettings,
} from '../../types/graph';
import {
    buildGraphData,
    findShortestPath,
    getFolderDescendantIds,
} from '../../utils/graphLinks';
import { GraphCanvas } from './GraphCanvas';
import { GraphLegend } from './GraphLegend';
import { GraphToolbar } from './GraphToolbar';
import { NoteLinksPanel } from './NoteLinksPanel';

type StringSet = Set<string>;

interface GraphsWorkspaceViewProps {
    workspaceTitle?: string;
    projectId: string | null;
    projectTitle: string;
    projectNotes: Note[];
    projectFolders?: Folder[];
    workspaceNotes?: Note[];
    workspaceFolders?: Folder[];
    activeNote: Note | null;
    manualLinks: NoteLinkDto[];
    manualLinkCount: number;
    isLinksLoading: boolean;
    isLinksSaving: boolean;
    highlightedFolderId?: string | null;
    onHighlightFolderChange?: (folderId: string | null) => void;
    getNoteContent: (noteId: string | null) => string;
    onSelectNote: (noteId: string) => void;
    onOpenNoteInEditor: (noteId: string) => void;
    onOpenLinkModal: (noteId: string) => void;
    onCreateManualLink?: (
        sourceNoteId: string,
        targetNoteId: string,
        projectId?: string | null
    ) => Promise<boolean> | boolean | void;
    onUpdateManualLinkLabel?: (
        sourceNoteId: string,
        targetNoteId: string,
        label: string | null,
        projectId?: string | null
    ) => Promise<boolean> | boolean | void;
    onRemoveManualLink: (
        sourceNoteId: string,
        targetNoteId: string,
        projectId?: string | null
    ) => Promise<boolean> | boolean | void;
    onUnlinkAllForNote?: (noteId: string) => Promise<boolean> | boolean | void;
    onRefreshLinks: () => void;
    onBackToEditor: () => void;
}

export function GraphsWorkspaceView({
                                        workspaceTitle,
                                        projectId,
                                        projectTitle,
                                        projectNotes,
                                        projectFolders = [],
                                        workspaceNotes,
                                        workspaceFolders,
                                        activeNote,
                                        manualLinks,
                                        manualLinkCount,
                                        isLinksLoading,
                                        isLinksSaving,
                                        highlightedFolderId,
                                        onHighlightFolderChange,
                                        getNoteContent,
                                        onSelectNote,
                                        onOpenNoteInEditor,
                                        onOpenLinkModal,
                                        onCreateManualLink,
                                        onUpdateManualLinkLabel,
                                        onRemoveManualLink,
                                        onUnlinkAllForNote,
                                        onRefreshLinks,
                                        onBackToEditor,
                                    }: GraphsWorkspaceViewProps) {
    const [settings, setSettings] = useState<GraphSettings>(DEFAULT_GRAPH_SETTINGS);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLinksPanelOpen, setIsLinksPanelOpen] = useState(true);
    const [fitSignal, setFitSignal] = useState(1);
    const [focusSignal, setFocusSignal] = useState(0);
    const [focusFolderSignal, setFocusFolderSignal] = useState(0);

    const [internalHighlightedFolderId, setInternalHighlightedFolderId] = useState<string | null>(
        null
    );
    const [collapsedFolderIds, setCollapsedFolderIds] = useState<StringSet>(() => new Set());
    const [pinnedNodeIds, setPinnedNodeIds] = useState<StringSet>(() => new Set());
    const [selectedNodeIds, setSelectedNodeIds] = useState<StringSet>(() => new Set());
    const [pathStartNoteId, setPathStartNoteId] = useState<string | null>(null);
    const [pathEndNoteId, setPathEndNoteId] = useState<string | null>(null);

    const positionsCacheRef = useRef<GraphPositionsMap>(new Map());

    const isControlledFolder = highlightedFolderId !== undefined;
    const activeHighlightedFolderId = isControlledFolder
        ? highlightedFolderId
        : internalHighlightedFolderId;

    const setHighlightedFolder = (folderId: string | null) => {
        if (onHighlightFolderChange) {
            onHighlightFolderChange(folderId);
        }
        if (!isControlledFolder) {
            setInternalHighlightedFolderId(folderId);
        }
        if (folderId) {
            setFocusFolderSignal((n) => n + 1);
        }
    };

    // Фокусируем камеру при внешней подсветке папки (например, кликом из сайдбара)
    useEffect(() => {
        if (activeHighlightedFolderId) {
            setFocusFolderSignal((n) => n + 1);
        }
    }, [activeHighlightedFolderId]);

    // Сброс кэша и временных выделений при смене проекта
    useEffect(() => {
        positionsCacheRef.current.clear();
        setSearchQuery('');
        setCollapsedFolderIds(new Set());
        setPinnedNodeIds(new Set());
        setSelectedNodeIds(new Set());
        setPathStartNoteId(null);
        setPathEndNoteId(null);
        setFitSignal((n) => n + 1);
    }, [projectId]);

    const canShowWorkspaceScope = Boolean(workspaceNotes && workspaceNotes.length > 0);
    const isWorkspaceScope = settings.scope === 'workspace' && canShowWorkspaceScope;

    const scopedNotes = isWorkspaceScope ? workspaceNotes! : projectNotes;
    const scopedFolders = isWorkspaceScope ? (workspaceFolders ?? projectFolders) : projectFolders;

    const noteById = useMemo(
        () => new Map(scopedNotes.map((n) => [n.id, n])),
        [scopedNotes]
    );

    const highlightedFolderIds = useMemo(() => {
        if (!activeHighlightedFolderId) return null;
        return getFolderDescendantIds(scopedFolders, activeHighlightedFolderId);
    }, [scopedFolders, activeHighlightedFolderId]);

    const highlightedFolderTitle = useMemo(() => {
        if (!activeHighlightedFolderId) return null;
        return scopedFolders.find((f) => f.id === activeHighlightedFolderId)?.title ?? null;
    }, [scopedFolders, activeHighlightedFolderId]);

    const graphData = useMemo(
        () =>
            buildGraphData({
                notes: scopedNotes,
                folders: scopedFolders,
                manualLinks,
                settings,
                activeNoteId: activeNote?.id ?? null,
                collapsedFolderIds,
                pinnedNodeIds,
                getNoteContent: (id) => getNoteContent(id),
                existingPositions: positionsCacheRef.current,
            }),
        [
            scopedNotes,
            scopedFolders,
            manualLinks,
            settings,
            activeNote?.id,
            collapsedFolderIds,
            pinnedNodeIds,
            getNoteContent,
        ]
    );

    const pathResult = useMemo(() => {
        if (!pathStartNoteId || !pathEndNoteId) return null;
        return findShortestPath(pathStartNoteId, pathEndNoteId, graphData.edges);
    }, [pathStartNoteId, pathEndNoteId, graphData.edges]);

    const handleSelectFromPanel = (noteId: string) => {
        onSelectNote(noteId);
        setFocusSignal((n) => n + 1);
    };

    const handleToggleFolderCollapse = (folderId: string) => {
        setCollapsedFolderIds((prev) => {
            const next = new Set(prev);
            if (next.has(folderId)) next.delete(folderId);
            else next.add(folderId);
            return next;
        });
    };

    const handleTogglePinNode = (nodeId: string) => {
        setPinnedNodeIds((prev) => {
            const next = new Set(prev);
            if (next.has(nodeId)) next.delete(nodeId);
            else next.add(nodeId);
            return next;
        });
    };

    const handleToggleSelectNode = (noteId: string) => {
        setSelectedNodeIds((prev) => {
            const next = new Set(prev);
            if (next.has(noteId)) next.delete(noteId);
            else next.add(noteId);
            return next;
        });
    };

    const handleClearSelection = () => {
        if (selectedNodeIds.size > 0) {
            setSelectedNodeIds(new Set());
        }
        if (activeHighlightedFolderId) {
            setHighlightedFolder(null);
        }
    };

    const handleShiftCreateLink = (sourceNoteId: string, targetNoteId: string) => {
        if (!onCreateManualLink) return;
        const sourceNote = noteById.get(sourceNoteId);
        void onCreateManualLink(sourceNoteId, targetNoteId, sourceNote?.projectId ?? projectId);
    };

    const handleDeleteEdge = async (edge: GraphEdge): Promise<boolean> => {
        if (!edge.manualSourceNoteId || !edge.manualTargetNoteId) return false;

        const res = await onRemoveManualLink(
            edge.manualSourceNoteId,
            edge.manualTargetNoteId,
            edge.projectId
        );

        // Если связь двусторонняя, удаляем и обратную ручную связь, чтобы ребро исчезло полностью
        if (edge.isBidirectional) {
            const hasReverseManual = manualLinks.some(
                (l) =>
                    l.sourceNoteId === edge.manualTargetNoteId &&
                    l.targetNoteId === edge.manualSourceNoteId
            );
            if (hasReverseManual) {
                await onRemoveManualLink(
                    edge.manualTargetNoteId,
                    edge.manualSourceNoteId,
                    edge.projectId
                );
            }
        }

        return res !== false;
    };

    const handleUpdateEdgeLabel = async (
        edge: GraphEdge,
        label: string | null
    ): Promise<boolean> => {
        if (!onUpdateManualLinkLabel || !edge.manualSourceNoteId || !edge.manualTargetNoteId) {
            return false;
        }
        const res = await onUpdateManualLinkLabel(
            edge.manualSourceNoteId,
            edge.manualTargetNoteId,
            label,
            edge.projectId
        );
        return res !== false;
    };

    const handleStartPathFrom = (noteId: string) => {
        setPathStartNoteId(noteId);
        setPathEndNoteId(null);
    };

    const handleCompletePathTo = (noteId: string) => {
        if (!pathStartNoteId || noteId === pathStartNoteId) {
            setPathStartNoteId(null);
            setPathEndNoteId(null);
            return;
        }
        setPathEndNoteId(noteId);
    };

    const handleClearPath = () => {
        setPathStartNoteId(null);
        setPathEndNoteId(null);
    };

    const handleLinkSelectedChain = async () => {
        if (!onCreateManualLink || selectedNodeIds.size < 2) return;
        const ids = Array.from(selectedNodeIds);
        for (let i = 0; i < ids.length - 1; i++) {
            const source = noteById.get(ids[i]);
            await onCreateManualLink(ids[i], ids[i + 1], source?.projectId ?? projectId);
        }
    };

    const selectedNotesCount = selectedNodeIds.size;
    const isPickingPathEnd = Boolean(pathStartNoteId && !pathEndNoteId);

    return (
        <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full bg-[#111113] text-gray-200 overflow-hidden">
            <GraphToolbar
                workspaceTitle={workspaceTitle}
                projectTitle={projectTitle}
                highlightedFolderTitle={highlightedFolderTitle}
                activeNoteTitle={activeNote?.title ?? null}
                canShowWorkspaceScope={canShowWorkspaceScope}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                settings={settings}
                onSettingsChange={setSettings}
                isLinksPanelOpen={isLinksPanelOpen}
                onToggleLinksPanel={() => setIsLinksPanelOpen((v) => !v)}
                onClearHighlightedFolder={() => setHighlightedFolder(null)}
                onFitView={() => setFitSignal((n) => n + 1)}
                onFocusActiveNode={() => setFocusSignal((n) => n + 1)}
                onOpenActiveNote={() => {
                    if (activeNote) onOpenNoteInEditor(activeNote.id);
                }}
                onBackToEditor={onBackToEditor}
                stats={{
                    nodes: graphData.nodes.length,
                    edges: graphData.edges.filter((e) => e.kind === 'note-link').length,
                    manualLinks: manualLinkCount,
                }}
            />

            <div className="flex flex-1 min-h-0 overflow-hidden">
                <div className="flex-1 min-w-0 min-h-0 relative">
                    {scopedNotes.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center px-6 text-gray-500 gap-3">
                            <div className="w-12 h-12 rounded-full bg-[#1a1a1e] border border-[#2a2a30] flex items-center justify-center">
                                <Network size={22} className="text-gray-500" />
                            </div>
                            <div className="space-y-1 max-w-sm">
                                <div className="text-sm font-medium text-gray-300">
                                    В проекте пока нет заметок
                                </div>
                                <div className="text-xs text-gray-500">
                                    Создайте хотя бы две заметки в боковой панели, чтобы построить
                                    граф и связать их между собой.
                                </div>
                            </div>
                        </div>
                    ) : (
                        <>
                            <GraphCanvas
                                data={graphData}
                                settings={settings}
                                activeNoteId={activeNote?.id ?? null}
                                searchQuery={searchQuery}
                                positionsCacheRef={positionsCacheRef}
                                fitSignal={fitSignal}
                                focusSignal={focusSignal}
                                focusFolderId={activeHighlightedFolderId}
                                focusFolderSignal={focusFolderSignal}
                                highlightedFolderIds={highlightedFolderIds}
                                selectedNodeIds={selectedNodeIds}
                                pathResult={pathResult}
                                pathStartNoteId={pathStartNoteId}
                                isSavingLink={isLinksSaving}
                                onSelectNode={onSelectNote}
                                onOpenNoteInEditor={onOpenNoteInEditor}
                                onToggleSelectNode={handleToggleSelectNode}
                                onClearSelection={handleClearSelection}
                                onSelectFolder={(folderId) =>
                                    setHighlightedFolder(
                                        folderId === activeHighlightedFolderId ? null : folderId
                                    )
                                }
                                onToggleFolderCollapse={handleToggleFolderCollapse}
                                onShiftCreateLink={
                                    onCreateManualLink ? handleShiftCreateLink : undefined
                                }
                                onDeleteEdge={handleDeleteEdge}
                                onUpdateEdgeLabel={
                                    onUpdateManualLinkLabel ? handleUpdateEdgeLabel : undefined
                                }
                                onOpenLinkModal={onOpenLinkModal}
                                onUnlinkAllForNote={
                                    onUnlinkAllForNote
                                        ? (noteId) => void onUnlinkAllForNote(noteId)
                                        : undefined
                                }
                                onTogglePinNode={handleTogglePinNode}
                                onStartPathFrom={handleStartPathFrom}
                                onCompletePathTo={handleCompletePathTo}
                            />

                            {/* Кликабельная легенда папок */}
                            <GraphLegend
                                folders={scopedFolders}
                                notes={scopedNotes}
                                highlightedFolderId={activeHighlightedFolderId}
                                collapsedFolderIds={collapsedFolderIds}
                                showFolderNodes={settings.showFolderNodes}
                                onSelectFolder={setHighlightedFolder}
                                onToggleFolderCollapse={handleToggleFolderCollapse}
                            />

                            {/* Плашка поиска пути между двумя заметками */}
                            {pathStartNoteId && (
                                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 max-w-lg flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#1a1c20]/95 border border-emerald-500/40 text-xs shadow-xl backdrop-blur-sm">
                                    <Route size={14} className="text-emerald-400 shrink-0" />
                                    {isPickingPathEnd ? (
                                        <span className="text-gray-200 truncate">
                                            Путь от{' '}
                                            <strong className="text-emerald-300">
                                                {noteById.get(pathStartNoteId)?.title ?? 'заметки'}
                                            </strong>
                                            : кликните по второй заметке
                                        </span>
                                    ) : pathResult ? (
                                        <span className="text-emerald-200 truncate">
                                            Путь ({pathResult.distance}{' '}
                                            {pathResult.distance === 1
                                                ? 'шаг'
                                                : pathResult.distance < 5
                                                    ? 'шага'
                                                    : 'шагов'}
                                            ):{' '}
                                            {pathResult.nodeIds
                                                .map((id) => noteById.get(id)?.title ?? id)
                                                .join(' → ')}
                                        </span>
                                    ) : (
                                        <span className="text-amber-300 truncate">
                                            Связь между выбранными заметками не найдена
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={handleClearPath}
                                        title="Сбросить поиск пути"
                                        className="p-0.5 rounded text-gray-400 hover:text-white transition-colors shrink-0"
                                    >
                                        <X size={13} />
                                    </button>
                                </div>
                            )}

                            {/* Плашка мультивыбора (Ctrl + клик) — база под групповые действия */}
                            {selectedNotesCount > 0 && (
                                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#1d1a26]/95 border border-purple-500/45 text-xs shadow-2xl backdrop-blur-sm">
                                    <div className="flex items-center gap-1.5 text-purple-200 font-medium">
                                        <CheckSquare size={14} className="text-purple-400" />
                                        <span>Выбрано заметок: {selectedNotesCount}</span>
                                    </div>

                                    {selectedNotesCount >= 2 && onCreateManualLink && (
                                        <button
                                            type="button"
                                            disabled={isLinksSaving}
                                            onClick={() => void handleLinkSelectedChain()}
                                            title="Связать выбранные заметки последовательно цепочкой"
                                            className="flex items-center gap-1 px-2 py-1 rounded bg-purple-600/80 hover:bg-purple-500 text-white transition-colors disabled:opacity-50"
                                        >
                                            <Link2 size={12} />
                                            <span>Связать цепочкой</span>
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => setSelectedNodeIds(new Set())}
                                        title="Сбросить выборку"
                                        className="p-1 rounded text-gray-400 hover:text-white hover:bg-[#2b2638] transition-colors"
                                    >
                                        <X size={13} />
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {isLinksPanelOpen && (
                    <NoteLinksPanel
                        activeNote={activeNote}
                        projectNotes={scopedNotes}
                        manualLinks={manualLinks}
                        getNoteContent={(id) => getNoteContent(id)}
                        isLoading={isLinksLoading}
                        isSaving={isLinksSaving}
                        onOpenLinkModal={onOpenLinkModal}
                        onRemoveManualLink={(sourceId, targetId) =>
                            void onRemoveManualLink(sourceId, targetId)
                        }
                        onUnlinkAll={
                            onUnlinkAllForNote
                                ? (noteId) => void onUnlinkAllForNote(noteId)
                                : undefined
                        }
                        onSelectNote={handleSelectFromPanel}
                        onRefresh={onRefreshLinks}
                    />
                )}
            </div>
        </div>
    );
}