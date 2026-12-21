import { useState } from 'react';
import MDEditor from '@uiw/react-md-editor';
import { FileText, Loader2 } from 'lucide-react';
import { EditorToolbar, type EditorMode } from './EditorToolbar';

interface NoteEditorProps {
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

export function NoteEditor({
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
                           }: NoteEditorProps) {
    const [mode, setMode] = useState<EditorMode>('live');

    if (isLoading) {
        return (
            <div className="flex-1 h-full bg-[#121212] flex items-center justify-center gap-2 text-gray-500 text-sm">
                <Loader2 size={18} className="animate-spin" />
                <span>Загрузка...</span>
            </div>
        );
    }

    if (!activeNoteId) {
        return (
            <div className="flex-1 h-full bg-[#121212] flex flex-col items-center justify-center gap-3 text-gray-500">
                <FileText size={32} className="text-gray-700" />
                <p className="text-sm">Выберите заметку слева или создайте новую (Alt+N)</p>
            </div>
        );
    }

    return (
        <div className="flex-1 h-full p-6 bg-[#121212] overflow-hidden flex flex-col" data-color-mode="dark">
            <EditorToolbar
                mode={mode}
                onModeChange={setMode}
                activeNoteId={activeNoteId}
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