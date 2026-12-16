import { useRichEditor } from '../../../hooks/useRichEditor';
import { useEditorWidth } from '../../../hooks/useEditorWidth';
import { useFileDrop } from '../../../hooks/useFileDrop';
import type { SaveStatus } from '../../../hooks/useAutoSave';
import { FileDropOverlay } from '../../common/FileDropOverlay';
import { EditorStateView } from './EditorStateView';
import { RichEditorToolbar } from './RichEditorToolbar';
import { RichEditorSurface } from './RichEditorSurface';

interface RichNoteEditorProps {
    content: string;
    onChangeContent: (val: string) => void;
    saveStatus: SaveStatus;
    onSave: () => void;
    onUndo: () => void;
    onRedo: () => void;
    canUndo: boolean;
    canRedo: boolean;
    activeNoteId: string | null;
    isLoading: boolean;
    onUploadFiles: (files: File[]) => void;
    isFileUploading: boolean;
    onRecordVoice: () => void;
    isRecording: boolean;
    isVoiceLoading: boolean;
    isVoiceDisabled: boolean;
    onDownloadError?: (message: string) => void;
}

export function RichNoteEditor({
                                   content,
                                   onChangeContent,
                                   saveStatus,
                                   onSave,
                                   onUndo,
                                   onRedo,
                                   canUndo,
                                   canRedo,
                                   activeNoteId,
                                   isLoading,
                                   onUploadFiles,
                                   isFileUploading,
                                   onRecordVoice,
                                   isRecording,
                                   isVoiceLoading,
                                   isVoiceDisabled,
                                   onDownloadError,
                               }: RichNoteEditorProps) {
    const editor = useRichEditor({
        content,
        activeNoteId,
        onChangeContent,
    });

    const {
        width,
        isFullWidth,
        isResizing,
        startResize,
        resetWidth,
        toggleFullWidth,
    } = useEditorWidth();

    const { isDragging, dragHandlers } = useFileDrop({
        onFilesDrop: onUploadFiles,
        disabled: isLoading || !activeNoteId || isFileUploading,
    });

    if (isLoading) {
        return <EditorStateView type="loading" />;
    }

    if (!activeNoteId) {
        return <EditorStateView type="empty" />;
    }

    return (
        <div
            {...dragHandlers}
            className="flex-1 min-h-0 px-5 py-4 bg-[#121212] overflow-hidden flex flex-col relative"
        >
            <FileDropOverlay isVisible={isDragging} />

            <RichEditorToolbar
                editor={editor}
                activeNoteId={activeNoteId}
                isFullWidth={isFullWidth}
                onToggleFullWidth={toggleFullWidth}
                saveStatus={saveStatus}
                onSave={onSave}
                onUndo={onUndo}
                onRedo={onRedo}
                canUndo={canUndo}
                canRedo={canRedo}
                onUploadFile={(file) => onUploadFiles([file])}
                isFileUploading={isFileUploading}
                onRecordVoice={onRecordVoice}
                isRecording={isRecording}
                isVoiceLoading={isVoiceLoading}
                isVoiceDisabled={isVoiceDisabled}
            />
            <RichEditorSurface
                editor={editor}
                isEmpty={!content.trim()}
                width={width}
                isFullWidth={isFullWidth}
                isResizing={isResizing}
                onStartResize={startResize}
                onResetWidth={resetWidth}
                onDownloadError={onDownloadError}
            />
        </div>
    );
}