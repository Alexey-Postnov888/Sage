import { useRichEditor } from '../../../hooks/useRichEditor';
import { useEditorWidth } from '../../../hooks/useEditorWidth';
import { EditorStateView } from './EditorStateView';
import { RichEditorToolbar } from './RichEditorToolbar';
import { RichEditorSurface } from './RichEditorSurface';

interface RichNoteEditorProps {
    content: string;
    onChangeContent: (val: string) => void;
    onSave: () => void;
    onUndo: () => void;
    onRedo: () => void;
    canUndo: boolean;
    canRedo: boolean;
    activeNoteId: string | null;
    isLoading: boolean;
    onUploadFile: (file: File) => void;
    isFileUploading: boolean;
    onRecordVoice: () => void;
    isRecording: boolean;
    isVoiceLoading: boolean;
    isVoiceDisabled: boolean;
}

export function RichNoteEditor({
                                   content,
                                   onChangeContent,
                                   onSave,
                                   onUndo,
                                   onRedo,
                                   canUndo,
                                   canRedo,
                                   activeNoteId,
                                   isLoading,
                                   onUploadFile,
                                   isFileUploading,
                                   onRecordVoice,
                                   isRecording,
                                   isVoiceLoading,
                                   isVoiceDisabled,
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

    if (isLoading) {
        return <EditorStateView type="loading" />;
    }

    if (!activeNoteId) {
        return <EditorStateView type="empty" />;
    }

    return (
        <div className="flex-1 h-full p-6 bg-[#121212] overflow-hidden flex flex-col">
            <RichEditorToolbar
                editor={editor}
                activeNoteId={activeNoteId}
                isFullWidth={isFullWidth}
                onToggleFullWidth={toggleFullWidth}
                onSave={onSave}
                onUndo={onUndo}
                onRedo={onRedo}
                canUndo={canUndo}
                canRedo={canRedo}
                onUploadFile={onUploadFile}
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
            />
        </div>
    );
}