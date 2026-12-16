import { useState } from 'react';
import MDEditor from '@uiw/react-md-editor';
import { EditorToolbar, type EditorMode } from './EditorToolbar';
import type { UploadedFileData } from '../../api/contentService';

interface NoteEditorProps {
    content: string;
    onChangeContent: (val: string) => void;
    onSave: () => void;
    activeNoteId: string | null;
    onFileUploaded: (fileData: UploadedFileData) => void;
    onRecordVoice: () => void;
    isRecording: boolean;
    isVoiceLoading: boolean;
    isVoiceDisabled: boolean;
}

export function NoteEditor({
                               content,
                               onChangeContent,
                               onSave,
                               activeNoteId,
                               onFileUploaded,
                               onRecordVoice,
                               isRecording,
                               isVoiceLoading,
                               isVoiceDisabled,
                           }: NoteEditorProps) {
    const [mode, setMode] = useState<EditorMode>('live');

    return (
        <div className="flex-1 h-full p-6 bg-[#121212] overflow-hidden flex flex-col" data-color-mode="dark">
            <EditorToolbar
                mode={mode}
                onModeChange={setMode}
                activeNoteId={activeNoteId}
                onSave={onSave}
                onFileUploaded={onFileUploaded}
                onRecordVoice={onRecordVoice}
                isRecording={isRecording}
                isVoiceLoading={isVoiceLoading}
                isVoiceDisabled={isVoiceDisabled}
            />

            <div className={`flex-1 overflow-hidden custom-md-editor ${mode === 'preview' ? 'full-preview' : ''}`}>
                <MDEditor
                    value={content}
                    onChange={(val) => onChangeContent(val || '')}
                    height="100%"
                    preview={mode}
                    hideToolbar={mode === 'preview'}
                    style={{ backgroundColor: 'transparent', color: '#d4d4d4' }}
                />
            </div>
        </div>
    );
}