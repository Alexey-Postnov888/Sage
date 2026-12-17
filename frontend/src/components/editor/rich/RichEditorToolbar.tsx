import type { Editor } from '@tiptap/react';
import type { SaveStatus } from '../../../hooks/useAutoSave';
import { FormattingButtons } from './FormattingButtons';
import { BlockButtons } from './BlockButtons';
import { HistoryButtons } from './HistoryButtons';
import { LayoutWidthButton } from './LayoutWidthButton';
import { EditorActionButtons } from './EditorActionButtons';

interface RichEditorToolbarProps {
    editor: Editor | null;
    activeNoteId: string | null;
    isFullWidth: boolean;
    onToggleFullWidth: () => void;
    saveStatus: SaveStatus;
    onSave: () => void;
    onUndo: () => void;
    onRedo: () => void;
    canUndo: boolean;
    canRedo: boolean;
    onUploadFile: (file: File) => void;
    isFileUploading: boolean;
    onRecordVoice: () => void;
    isRecording: boolean;
    isVoiceLoading: boolean;
    isVoiceDisabled: boolean;
}

export function RichEditorToolbar({
                                      editor,
                                      activeNoteId,
                                      isFullWidth,
                                      onToggleFullWidth,
                                      saveStatus,
                                      onSave,
                                      onUndo,
                                      onRedo,
                                      canUndo,
                                      canRedo,
                                      onUploadFile,
                                      isFileUploading,
                                      onRecordVoice,
                                      isRecording,
                                      isVoiceLoading,
                                      isVoiceDisabled,
                                  }: RichEditorToolbarProps) {
    return (
        <div className="@container flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#2a2a2a]">
            <div className="flex items-center min-w-0 overflow-x-auto custom-scrollbar">
                <div className="flex items-center gap-1 shrink-0">
                    <FormattingButtons editor={editor} />
                    <div className="w-px h-4 bg-[#2a2a2a] mx-1" />
                    <BlockButtons editor={editor} />
                    <div className="w-px h-4 bg-[#2a2a2a] mx-1" />
                    <HistoryButtons
                        onUndo={onUndo}
                        onRedo={onRedo}
                        canUndo={canUndo}
                        canRedo={canRedo}
                    />
                    <div className="w-px h-4 bg-[#2a2a2a] mx-1" />
                    <LayoutWidthButton
                        isFullWidth={isFullWidth}
                        onToggle={onToggleFullWidth}
                    />
                </div>
            </div>

            <EditorActionButtons
                activeNoteId={activeNoteId}
                saveStatus={saveStatus}
                onSave={onSave}
                onUploadFile={onUploadFile}
                isFileUploading={isFileUploading}
                onRecordVoice={onRecordVoice}
                isRecording={isRecording}
                isVoiceLoading={isVoiceLoading}
                isVoiceDisabled={isVoiceDisabled}
            />
        </div>
    );
}