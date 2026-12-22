import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { SidebarContainer, type SidebarContainerHandle } from './sidebar/SidebarContainer';
import { WorkspaceContainer } from './workspace/WorkspaceContainer';
import { ChatContainer, type ChatContainerHandle } from './chat/ChatContainer';
import { ConfirmModal } from './common/ConfirmModal';
import { PluginsModal } from './plugins/PluginsModal';
import { GraphsWorkspaceView } from './graphs/GraphsWorkspaceView';
import { NoteLinksPanel } from './graphs/NoteLinksPanel';
import { LinkNotesModal } from './graphs/LinkNotesModal';
import { useNotes } from '../hooks/useNotes';
import { useNoteLinks } from '../hooks/useNoteLinks';
import { useSplitLayout } from '../hooks/useSplitLayout';
import { useChat } from '../hooks/useChat';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import { useHotkeys } from '../hooks/useHotkeys';
import { extractWikiLinkTargets, getNoteConnections } from '../utils/graphLinks';
import type { SplitDirection } from '../utils/layoutTree';
import type { Note } from '../types';

export function MainLayout() {
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [isPluginsOpen, setIsPluginsOpen] = useState(false);
    const [isGraphOpen, setIsGraphOpen] = useState(false);
    const [isLinksPanelOpen, setIsLinksPanelOpen] = useState(false);
    const [graphSelectedNoteId, setGraphSelectedNoteId] = useState<string | null>(null);
    const [graphHighlightedFolderId, setGraphHighlightedFolderId] = useState<string | null>(null);
    const [linkModalNoteId, setLinkModalNoteId] = useState<string | null>(null);
    const [voiceFolderId, setVoiceFolderId] = useState<string | null>(null);
    const [noteToDelete, setNoteToDelete] = useState<Note | null>(null);

    const sidebarRef = useRef<SidebarContainerHandle>(null);
    const chatRef = useRef<ChatContainerHandle>(null);

    const notesState = useNotes();

    const workspaceProjectIds = useMemo(
        () => notesState.workspaceProjects.map((p) => p.id),
        [notesState.workspaceProjects]
    );

    const noteLinks = useNoteLinks(
        notesState.activeProjectId,
        isGraphOpen ? workspaceProjectIds : undefined
    );
    const voice = useVoiceRecorder();

    const splitLayout = useSplitLayout({
        notes: notesState.notes,
        isLoading: notesState.isLoading,
        fallbackNoteId: notesState.activeNoteId,
        onBeforeLeaveNote: (noteId) => {
            void notesState.flushNoteSave(noteId);
        },
    });

    useEffect(() => {
        if (!splitLayout.isReady) return;
        if (splitLayout.activeNoteId !== notesState.activeNoteId) {
            notesState.setActiveNoteId(splitLayout.activeNoteId);
        }
    }, [
        splitLayout.isReady,
        splitLayout.activeNoteId,
        notesState.activeNoteId,
        notesState.setActiveNoteId,
    ]);

    useEffect(() => {
        setGraphSelectedNoteId(null);
        setGraphHighlightedFolderId(null);
    }, [notesState.activeProjectId]);

    const chat = useChat({
        onCreateNoteFromChat: async (title, text, folderId) => {
            const created = await notesState.createNote(title, folderId || null, text, {
                select: false,
            });
            if (created) {
                setIsGraphOpen(false);
                splitLayout.openNoteInActivePane(created.id, { newTab: true });
                return true;
            }
            return false;
        },
    });

    const handleDeleteNote = useCallback(
        async (noteId: string) => {
            await notesState.deleteNote(noteId);
            void noteLinks.cleanupNoteLinks(noteId);
            setGraphSelectedNoteId((prev) => (prev === noteId ? null : prev));
            setLinkModalNoteId((prev) => (prev === noteId ? null : prev));
        },
        [notesState, noteLinks]
    );

    const handleOpenNoteFromSidebar = useCallback(
        (noteId: string, options?: { newTab?: boolean }) => {
            if (isGraphOpen && !options?.newTab) {
                setGraphHighlightedFolderId(null);
                setGraphSelectedNoteId(noteId);
                return;
            }
            setIsGraphOpen(false);
            splitLayout.openNoteInActivePane(noteId, options);
        },
        [isGraphOpen, splitLayout]
    );

    const handleOpenNoteInSplitFromSidebar = useCallback(
        (noteId: string, direction: SplitDirection) => {
            setIsGraphOpen(false);
            splitLayout.openNoteInSplit(noteId, direction);
        },
        [splitLayout]
    );

    const handleToggleGraph = useCallback(() => {
        setIsGraphOpen((prev) => {
            if (!prev) {
                setGraphSelectedNoteId(notesState.activeNoteId);
            }
            return !prev;
        });
    }, [notesState.activeNoteId]);

    const handleShowNoteInGraph = useCallback((noteId: string) => {
        setGraphHighlightedFolderId(null);
        setGraphSelectedNoteId(noteId);
        setIsGraphOpen(true);
    }, []);

    const handleShowFolderInGraph = useCallback((folderId: string) => {
        setGraphHighlightedFolderId(folderId);
        setIsGraphOpen(true);
    }, []);

    const handleOpenNoteFromGraph = useCallback(
        (noteId: string) => {
            setIsGraphOpen(false);
            splitLayout.openNoteInActivePane(noteId);
        },
        [splitLayout]
    );

    const handleCreateNoteInGraph = useCallback(
        async (title: string, folderId: string | null, overrideProjectId: string | null) => {
            const targetProjectId = overrideProjectId ?? notesState.activeProjectId;
            if (!targetProjectId) return;

            if (targetProjectId !== notesState.activeProjectId) {
                await notesState.selectProject(targetProjectId);
            }

            const created = await notesState.createNote(title, folderId, '', { select: false });
            if (created) {
                setGraphSelectedNoteId(created.id);
                if (folderId) {
                    setGraphHighlightedFolderId(folderId);
                }
            }
        },
        [notesState]
    );

    const handleCreateFolderInGraph = useCallback(
        async (
            title: string,
            parentFolderId: string | null,
            overrideProjectId: string | null
        ) => {
            const targetProjectId = overrideProjectId ?? notesState.activeProjectId;
            if (!targetProjectId) return;

            if (targetProjectId !== notesState.activeProjectId) {
                await notesState.selectProject(targetProjectId);
            }

            const created = await notesState.createFolder(title, parentFolderId);
            if (created) {
                setGraphHighlightedFolderId(created.id);
            }
        },
        [notesState]
    );

    const handleOpenLinkModal = useCallback((noteId: string) => {
        setLinkModalNoteId(noteId);
    }, []);

    const handleTriggerSummarize = useCallback(
        (noteId?: string) => {
            setIsChatOpen(true);

            const targetNote = noteId
                ? notesState.notes.find((n) => n.id === noteId) ?? null
                : notesState.activeNote;

            if (noteId && targetNote && notesState.activeNoteId !== noteId) {
                notesState.setActiveNoteId(noteId);
                void notesState.flushNoteSave(noteId);
            }

            const trigger = () => {
                const chatHandle = chatRef.current as
                    | (ChatContainerHandle & {
                    triggerSummarize: (targetNoteId?: string) => void;
                })
                    | null;
                chatHandle?.triggerSummarize(targetNote?.id ?? noteId);
            };

            if (noteId && notesState.activeNoteId !== noteId) {
                window.requestAnimationFrame(trigger);
            } else {
                trigger();
            }
        },
        [notesState]
    );

    const handleTriggerOcr = useCallback(
        (noteId?: string) => {
            setIsChatOpen(true);

            const targetNote = noteId
                ? notesState.notes.find((n) => n.id === noteId) ?? null
                : notesState.activeNote;

            if (noteId && targetNote && notesState.activeNoteId !== noteId) {
                notesState.setActiveNoteId(noteId);
                void notesState.flushNoteSave(noteId);
            }

            const trigger = () => {
                const chatHandle = chatRef.current as
                    | (ChatContainerHandle & {
                    triggerOcr: (targetNoteId?: string) => void;
                })
                    | null;
                chatHandle?.triggerOcr(targetNote?.id ?? noteId);
            };

            if (noteId && notesState.activeNoteId !== noteId) {
                window.requestAnimationFrame(trigger);
            } else {
                trigger();
            }
        },
        [notesState]
    );

    useHotkeys(
        {
            onCreateNote: () => {
                const targetFolderId = notesState.activeNote?.folderId ?? null;
                sidebarRef.current?.startCreateNote(targetFolderId);
            },
            onDeleteNote: () => {
                if (notesState.activeNote) {
                    setNoteToDelete(notesState.activeNote);
                }
            },
            onSummarize: () => handleTriggerSummarize(notesState.activeNote?.id),
            onOcr: () => handleTriggerOcr(notesState.activeNote?.id),
            onUndo: notesState.undo,
            onRedo: notesState.redo,
            onSave: () => void notesState.saveNow(),
        },
        !!noteToDelete || isPluginsOpen || !!linkModalNoteId || isGraphOpen
    );

    useEffect(() => {
        if (!notesState.error) return;
        const timer = window.setTimeout(notesState.clearError, 5000);
        return () => window.clearTimeout(timer);
    }, [notesState.error, notesState.clearError]);

    useEffect(() => {
        if (!noteLinks.error) return;
        const timer = window.setTimeout(noteLinks.clearError, 5000);
        return () => window.clearTimeout(timer);
    }, [noteLinks.error, noteLinks.clearError]);

    const handleChatVoiceStart = async (folderId: string | null = null) => {
        setIsChatOpen(true);

        if (voice.activeTarget !== null) return;

        setVoiceFolderId(folderId ?? null);
        try {
            await voice.startRecording('chat');
        } catch (e) {
            setVoiceFolderId(null);
            const message = e instanceof Error ? e.message : 'Ошибка записи голоса.';
            chat.addMessage('assistant', message);
        }
    };

    const getNoteLinkCount = useCallback(
        (noteId: string) => {
            const connections = getNoteConnections(
                noteId,
                notesState.projectNotes,
                noteLinks.links,
                (id) => notesState.getNoteContent(id)
            );
            const uniqueIds = new Set<string>([
                ...connections.outgoing.map((e) => e.noteId),
                ...connections.incoming.map((e) => e.noteId),
            ]);
            return uniqueIds.size;
        },
        [notesState.projectNotes, notesState.getNoteContent, noteLinks.links]
    );

    const activeWorkspaceTitle = useMemo(
        () =>
            notesState.workspaces.find((w) => w.id === notesState.activeWorkspaceId)?.title ??
            'Воркспейс',
        [notesState.workspaces, notesState.activeWorkspaceId]
    );

    const activeProjectTitle = useMemo(
        () =>
            notesState.workspaceProjects.find((p) => p.id === notesState.activeProjectId)?.title ??
            'Проект',
        [notesState.workspaceProjects, notesState.activeProjectId]
    );

    const workspaceProjectIdSet = useMemo(
        () => new Set(workspaceProjectIds),
        [workspaceProjectIds]
    );

    const workspaceNotes = useMemo(
        () => notesState.notes.filter((n) => workspaceProjectIdSet.has(n.projectId)),
        [notesState.notes, workspaceProjectIdSet]
    );

    const workspaceFolders = useMemo(
        () => notesState.folders.filter((f) => workspaceProjectIdSet.has(f.projectId)),
        [notesState.folders, workspaceProjectIdSet]
    );

    const graphActiveNote = useMemo(() => {
        const targetId = graphSelectedNoteId ?? notesState.activeNoteId;
        if (!targetId) return null;
        return (
            workspaceNotes.find((n) => n.id === targetId) ??
            notesState.projectNotes.find((n) => n.id === targetId) ??
            null
        );
    }, [graphSelectedNoteId, notesState.activeNoteId, workspaceNotes, notesState.projectNotes]);

    const linkModalNote = useMemo(
        () => (linkModalNoteId ? notesState.notes.find((n) => n.id === linkModalNoteId) ?? null : null),
        [linkModalNoteId, notesState.notes]
    );

    const linkModalCandidates = useMemo(() => {
        if (!linkModalNote) return notesState.projectNotes;
        return notesState.notes.filter((n) => n.projectId === linkModalNote.projectId);
    }, [linkModalNote, notesState.notes, notesState.projectNotes]);

    const linkModalInitialTargetIds = useMemo(
        () => noteLinks.getManualTargetIds(linkModalNoteId),
        [noteLinks.getManualTargetIds, linkModalNoteId]
    );

    const linkModalWikiLinkedIds = useMemo(() => {
        if (!linkModalNote) return [];
        return extractWikiLinkTargets(
            notesState.getNoteContent(linkModalNote.id),
            linkModalCandidates
        );
    }, [linkModalNote, linkModalCandidates, notesState.getNoteContent]);

    const activeError = notesState.error ?? noteLinks.error;
    const handleClearActiveError = () => {
        if (notesState.error) notesState.clearError();
        if (noteLinks.error) noteLinks.clearError();
    };

    return (
        <div className="flex h-screen bg-[#121212] text-gray-200 overflow-hidden font-sans relative">
            <SidebarContainer
                ref={sidebarRef}
                notesState={notesState}
                isGraphOpen={isGraphOpen}
                highlightedFolderId={graphHighlightedFolderId}
                onOpenNote={handleOpenNoteFromSidebar}
                onOpenNoteInSplit={handleOpenNoteInSplitFromSidebar}
                onDeleteNote={handleDeleteNote}
                onChatVoiceStart={(folderId) => void handleChatVoiceStart(folderId)}
                onSummarize={handleTriggerSummarize}
                onOcr={handleTriggerOcr}
                onOpenPlugins={() => setIsPluginsOpen(true)}
                onToggleGraph={handleToggleGraph}
                onLinkNote={handleOpenLinkModal}
                onUnlinkAllForNote={(noteId) => void noteLinks.unlinkAllForNote(noteId)}
                onShowNoteInGraph={handleShowNoteInGraph}
                onShowFolderInGraph={handleShowFolderInGraph}
                onHighlightFolder={setGraphHighlightedFolderId}
            />

            {isGraphOpen ? (
                <GraphsWorkspaceView
                    workspaceId={notesState.activeWorkspaceId}
                    workspaceTitle={activeWorkspaceTitle}
                    workspaceProjects={notesState.workspaceProjects}
                    projectId={notesState.activeProjectId}
                    projectTitle={activeProjectTitle}
                    projectNotes={notesState.projectNotes}
                    projectFolders={notesState.projectFolders}
                    workspaceNotes={workspaceNotes}
                    workspaceFolders={workspaceFolders}
                    activeNote={graphActiveNote}
                    manualLinks={noteLinks.links}
                    manualLinkCount={noteLinks.manualLinkCount}
                    isLinksLoading={noteLinks.isLoading}
                    isLinksSaving={noteLinks.isSaving}
                    highlightedFolderId={graphHighlightedFolderId}
                    onHighlightFolderChange={setGraphHighlightedFolderId}
                    getNoteContent={notesState.getNoteContent}
                    onSelectNote={setGraphSelectedNoteId}
                    onOpenNoteInEditor={handleOpenNoteFromGraph}
                    onOpenLinkModal={handleOpenLinkModal}
                    onCreateNoteInGraph={handleCreateNoteInGraph}
                    onCreateFolderInGraph={handleCreateFolderInGraph}
                    onCreateManualLink={(sourceId, targetId, overrideProjectId) =>
                        noteLinks.createLink(sourceId, targetId, null, overrideProjectId)
                    }
                    onUpdateManualLinkLabel={(sourceId, targetId, label, overrideProjectId) =>
                        noteLinks.updateLinkLabel(sourceId, targetId, label, overrideProjectId)
                    }
                    onRemoveManualLink={(sourceId, targetId, overrideProjectId) =>
                        noteLinks.deleteLink(sourceId, targetId, overrideProjectId)
                    }
                    onUnlinkAllForNote={(noteId) => noteLinks.unlinkAllForNote(noteId)}
                    onRefreshLinks={() => void noteLinks.refreshLinks()}
                    onBackToEditor={() => setIsGraphOpen(false)}
                />
            ) : (
                <>
                    <WorkspaceContainer
                        notesState={notesState}
                        splitLayout={splitLayout}
                        isChatOpen={isChatOpen}
                        isLinksPanelOpen={isLinksPanelOpen}
                        getNoteLinkCount={getNoteLinkCount}
                        onToggleChat={() => setIsChatOpen(!isChatOpen)}
                        onToggleLinksPanel={() => setIsLinksPanelOpen((v) => !v)}
                        onOpenLinkModal={handleOpenLinkModal}
                        onShowNoteInGraph={handleShowNoteInGraph}
                        voice={voice}
                        addMessage={chat.addMessage}
                    />

                    {isLinksPanelOpen && (
                        <NoteLinksPanel
                            activeNote={notesState.activeNote}
                            projectNotes={notesState.projectNotes}
                            manualLinks={noteLinks.links}
                            getNoteContent={(id) => notesState.getNoteContent(id)}
                            isLoading={noteLinks.isLoading}
                            isSaving={noteLinks.isSaving}
                            onOpenLinkModal={handleOpenLinkModal}
                            onRemoveManualLink={(sourceId, targetId) =>
                                void noteLinks.deleteLink(sourceId, targetId)
                            }
                            onUnlinkAll={(noteId) => void noteLinks.unlinkAllForNote(noteId)}
                            onSelectNote={(noteId) => splitLayout.openNoteInActivePane(noteId)}
                            onRefresh={() => void noteLinks.refreshLinks()}
                            onOpenInGraph={handleShowNoteInGraph}
                            onClose={() => setIsLinksPanelOpen(false)}
                        />
                    )}
                </>
            )}

            <ChatContainer
                ref={chatRef}
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
                notesState={notesState}
                voice={voice}
                chat={chat}
                voiceFolderId={voiceFolderId}
                onResetVoiceFolderId={() => setVoiceFolderId(null)}
                onOpenNote={(noteId) => {
                    setIsGraphOpen(false);
                    splitLayout.openNoteInActivePane(noteId, { newTab: true });
                }}
            />

            <LinkNotesModal
                isOpen={!!linkModalNote}
                sourceNote={linkModalNote}
                candidates={linkModalCandidates}
                initialSelectedIds={linkModalInitialTargetIds}
                wikiLinkedIds={linkModalWikiLinkedIds}
                isSaving={noteLinks.isSaving}
                onClose={() => setLinkModalNoteId(null)}
                onSave={(targetIds) => {
                    if (!linkModalNote) return false;
                    return noteLinks.setLinksForNote(
                        linkModalNote.id,
                        targetIds,
                        linkModalNote.projectId
                    );
                }}
            />

            <PluginsModal
                isOpen={isPluginsOpen}
                onClose={() => setIsPluginsOpen(false)}
            />

            <ConfirmModal
                isOpen={!!noteToDelete}
                title="Удаление заметки"
                message={`Вы уверены, что хотите удалить заметку "${noteToDelete?.title}"?`}
                onConfirm={() => {
                    if (noteToDelete) void handleDeleteNote(noteToDelete.id);
                    setNoteToDelete(null);
                }}
                onCancel={() => setNoteToDelete(null)}
            />

            {activeError && (
                <div className="fixed bottom-4 right-4 z-50 flex items-center gap-3 bg-[#1e1e1e] border border-red-500/40 text-red-300 px-4 py-3 rounded-md shadow-2xl text-sm animate-in">
                    <AlertCircle size={16} className="text-red-400 shrink-0" />
                    <span>{activeError}</span>
                    <button
                        onClick={handleClearActiveError}
                        className="text-gray-500 hover:text-gray-300 transition-colors"
                        title="Закрыть"
                    >
                        <X size={14} />
                    </button>
                </div>
            )}
        </div>
    );
}