import { useRef } from 'react';
import {
    MAX_PANES,
    getMinSize,
    type LayoutNode,
    type SplitDirection,
    type SplitPlacement,
} from '../../utils/layoutTree';
import type { useNotes } from '../../hooks/useNotes';
import { EditorPane } from './EditorPane';
import { SplitDivider } from './SplitDivider';

interface SplitNodeViewProps {
    node: LayoutNode;
    activePaneId: string;
    paneCount: number;
    isTopRight: boolean;
    isChatOpen: boolean;
    isLinksPanelOpen: boolean;
    notesState: ReturnType<typeof useNotes>;
    recordingPaneId: string | null;
    isVoiceRecording: boolean;
    isVoiceRecognizing: boolean;
    voiceActiveTarget: string | null;
    getNoteLinkCount: (noteId: string) => number;
    onFocusPane: (paneId: string) => void;
    onSelectTab: (paneId: string, tabId: string) => void;
    onCloseTab: (paneId: string, tabId: string) => void;
    onAddTab: (paneId: string) => void;
    onSplit: (
        paneId: string,
        direction: SplitDirection,
        noteId?: string | null,
        placement?: SplitPlacement
    ) => void;
    onClosePane: (paneId: string) => void;
    onResizeSplit: (
        splitId: string,
        ratio: number,
        minRatio?: number,
        maxRatio?: number
    ) => void;
    onToggleChat: () => void;
    onToggleLinksPanel: () => void;
    onOpenLinkModal: (noteId: string) => void;
    onShowNoteInGraph: (noteId: string) => void;
    onOpenNoteInPane: (paneId: string, noteId: string, options?: { newTab?: boolean }) => void;
    onCreateNoteInPane: (paneId: string) => void;
    onRecordVoice: (paneId: string, noteId: string) => void;
    addMessage: (role: 'user' | 'assistant', text: string) => void;
}

export function SplitNodeView(props: SplitNodeViewProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const { node } = props;

    if (node.type === 'leaf') {
        const isThisPaneRecording =
            props.isVoiceRecording &&
            props.voiceActiveTarget === 'editor' &&
            props.recordingPaneId === node.id;

        const isThisPaneVoiceLoading =
            props.isVoiceRecognizing &&
            props.voiceActiveTarget === 'editor' &&
            props.recordingPaneId === node.id;

        const isThisPaneVoiceDisabled =
            props.voiceActiveTarget !== null &&
            !(props.voiceActiveTarget === 'editor' && props.recordingPaneId === node.id);

        return (
            <EditorPane
                leaf={node}
                isPaneActive={node.id === props.activePaneId}
                canClosePane={props.paneCount > 1}
                isMaxPanes={props.paneCount >= MAX_PANES}
                isTopRightPane={props.isTopRight}
                isChatOpen={props.isChatOpen}
                isLinksPanelOpen={props.isLinksPanelOpen}
                notesState={props.notesState}
                isRecording={isThisPaneRecording}
                isVoiceLoading={isThisPaneVoiceLoading}
                isVoiceDisabled={isThisPaneVoiceDisabled}
                getNoteLinkCount={props.getNoteLinkCount}
                onFocusPane={() => props.onFocusPane(node.id)}
                onSelectTab={(tabId) => props.onSelectTab(node.id, tabId)}
                onCloseTab={(tabId) => props.onCloseTab(node.id, tabId)}
                onAddTab={() => props.onAddTab(node.id)}
                onSplit={(dir, noteId, placement) => props.onSplit(node.id, dir, noteId, placement)}
                onClosePane={() => props.onClosePane(node.id)}
                onToggleChat={props.onToggleChat}
                onToggleLinksPanel={props.onToggleLinksPanel}
                onOpenLinkModal={props.onOpenLinkModal}
                onShowNoteInGraph={props.onShowNoteInGraph}
                onOpenNoteInPane={(noteId, options) =>
                    props.onOpenNoteInPane(node.id, noteId, options)
                }
                onCreateNoteInPane={() => props.onCreateNoteInPane(node.id)}
                onRecordVoice={props.onRecordVoice}
                addMessage={props.addMessage}
            />
        );
    }

    const isRow = node.direction === 'row';
    const minFirstPx = getMinSize(node.first, node.direction);
    const minSecondPx = getMinSize(node.second, node.direction);

    return (
        <div
            ref={containerRef}
            className={`flex flex-1 min-w-0 min-h-0 w-full h-full overflow-hidden ${
                isRow ? 'flex-row' : 'flex-col'
            }`}
        >
            <div
                style={{ flex: `${node.ratio} 1 0%` }}
                className="flex min-w-0 min-h-0 overflow-hidden"
            >
                <SplitNodeView
                    {...props}
                    node={node.first}
                    isTopRight={isRow ? false : props.isTopRight}
                />
            </div>

            <SplitDivider
                direction={node.direction}
                containerRef={containerRef}
                minFirstPx={minFirstPx}
                minSecondPx={minSecondPx}
                onResize={(ratio, minRatio, maxRatio) =>
                    props.onResizeSplit(node.id, ratio, minRatio, maxRatio)
                }
                onReset={(minRatio, maxRatio) =>
                    props.onResizeSplit(node.id, 0.5, minRatio, maxRatio)
                }
            />

            <div
                style={{ flex: `${1 - node.ratio} 1 0%` }}
                className="flex min-w-0 min-h-0 overflow-hidden"
            >
                <SplitNodeView
                    {...props}
                    node={node.second}
                    isTopRight={isRow ? props.isTopRight : false}
                />
            </div>
        </div>
    );
}