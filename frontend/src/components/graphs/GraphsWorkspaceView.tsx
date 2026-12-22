import { useEffect, useMemo, useRef, useState } from 'react';
import { Network } from 'lucide-react';
import type { NoteLinkDto } from '../../api/commands';
import type { Note } from '../../types';
import {
    DEFAULT_GRAPH_SETTINGS,
    type GraphNodePosition,
    type GraphSettings,
} from '../../types/graph';
import { buildGraphData } from '../../utils/graphLinks';
import { GraphCanvas } from './GraphCanvas';
import { GraphToolbar } from './GraphToolbar';
import { NoteLinksPanel } from './NoteLinksPanel';

type GraphPositionsMap = Map<string, GraphNodePosition>;

interface GraphsWorkspaceViewProps {
    projectId: string | null;
    projectTitle: string;
    projectNotes: Note[];
    activeNote: Note | null;
    manualLinks: NoteLinkDto[];
    manualLinkCount: number;
    isLinksLoading: boolean;
    isLinksSaving: boolean;
    getNoteContent: (noteId: string | null) => string;
    onSelectNote: (noteId: string) => void;
    onOpenNoteInEditor: (noteId: string) => void;
    onOpenLinkModal: (noteId: string) => void;
    onRemoveManualLink: (sourceNoteId: string, targetNoteId: string) => void;
    onRefreshLinks: () => void;
    onBackToEditor: () => void;
}

export function GraphsWorkspaceView({
                                        projectId,
                                        projectTitle,
                                        projectNotes,
                                        activeNote,
                                        manualLinks,
                                        manualLinkCount,
                                        isLinksLoading,
                                        isLinksSaving,
                                        getNoteContent,
                                        onSelectNote,
                                        onOpenNoteInEditor,
                                        onOpenLinkModal,
                                        onRemoveManualLink,
                                        onRefreshLinks,
                                        onBackToEditor,
                                    }: GraphsWorkspaceViewProps) {
    const [settings, setSettings] = useState<GraphSettings>(DEFAULT_GRAPH_SETTINGS);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLinksPanelOpen, setIsLinksPanelOpen] = useState(true);
    const [fitSignal, setFitSignal] = useState(1);
    const [focusSignal, setFocusSignal] = useState(0);

    const positionsCacheRef = useRef<GraphPositionsMap>(new Map());

    useEffect(() => {
        positionsCacheRef.current.clear();
        setSearchQuery('');
        setFitSignal((n) => n + 1);
    }, [projectId]);

    const graphData = useMemo(
        () =>
            buildGraphData({
                notes: projectNotes,
                manualLinks,
                settings,
                activeNoteId: activeNote?.id ?? null,
                getNoteContent: (id) => getNoteContent(id),
                existingPositions: positionsCacheRef.current,
            }),
        [projectNotes, manualLinks, settings, activeNote?.id, getNoteContent]
    );

    const handleSelectFromPanel = (noteId: string) => {
        onSelectNote(noteId);
        setFocusSignal((n) => n + 1);
    };

    return (
        <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full bg-[#111113] text-gray-200 overflow-hidden">
            <GraphToolbar
                projectTitle={projectTitle}
                activeNoteTitle={activeNote?.title ?? null}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                settings={settings}
                onSettingsChange={setSettings}
                isLinksPanelOpen={isLinksPanelOpen}
                onToggleLinksPanel={() => setIsLinksPanelOpen((v) => !v)}
                onFitView={() => setFitSignal((n) => n + 1)}
                onFocusActiveNode={() => setFocusSignal((n) => n + 1)}
                onOpenActiveNote={() => {
                    if (activeNote) onOpenNoteInEditor(activeNote.id);
                }}
                onBackToEditor={onBackToEditor}
                stats={{
                    nodes: graphData.nodes.length,
                    edges: graphData.edges.length,
                    manualLinks: manualLinkCount,
                }}
            />

            <div className="flex flex-1 min-h-0 overflow-hidden">
                <div className="flex-1 min-w-0 min-h-0 relative">
                    {projectNotes.length === 0 ? (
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
                        <GraphCanvas
                            data={graphData}
                            settings={settings}
                            activeNoteId={activeNote?.id ?? null}
                            searchQuery={searchQuery}
                            positionsCacheRef={positionsCacheRef}
                            fitSignal={fitSignal}
                            focusSignal={focusSignal}
                            onSelectNode={onSelectNote}
                            onOpenNoteInEditor={onOpenNoteInEditor}
                        />
                    )}
                </div>

                {isLinksPanelOpen && (
                    <NoteLinksPanel
                        activeNote={activeNote}
                        projectNotes={projectNotes}
                        manualLinks={manualLinks}
                        getNoteContent={(id) => getNoteContent(id)}
                        isLoading={isLinksLoading}
                        isSaving={isLinksSaving}
                        onOpenLinkModal={onOpenLinkModal}
                        onRemoveManualLink={onRemoveManualLink}
                        onSelectNote={handleSelectFromPanel}
                        onRefresh={onRefreshLinks}
                    />
                )}
            </div>
        </div>
    );
}