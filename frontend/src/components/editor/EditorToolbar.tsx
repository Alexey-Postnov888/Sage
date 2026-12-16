import { Eye, Columns, Edit3, Save } from 'lucide-react';
import { FileUploader } from '../common/FileUploader';
import { VoiceRecorderButton } from '../common/VoiceRecorderButton';
import type { UploadedFileData } from '../../api/contentService';

export type EditorMode = 'edit' | 'live' | 'preview';

interface EditorToolbarProps {
    mode: EditorMode;
    onModeChange: (mode: EditorMode) => void;
    activeNoteId: string | null;
    onSave: () => void;
    onFileUploaded: (fileData: UploadedFileData) => void;
    onRecordVoice: () => void;
    isRecording: boolean;
    isVoiceLoading: boolean;
    isVoiceDisabled: boolean;
}

export function EditorToolbar({
                                  mode,
                                  onModeChange,
                                  activeNoteId,
                                  onSave,
                                  onFileUploaded,
                                  onRecordVoice,
                                  isRecording,
                                  isVoiceLoading,
                                  isVoiceDisabled,
                              }: EditorToolbarProps) {
    return (
        <div className="flex justify-between items-center mb-2">
            <div className="flex gap-1">
                <button
                    onClick={() => onModeChange('edit')}
                    className={`p-1.5 rounded ${mode === 'edit' ? 'bg-[#333] text-white' : 'text-gray-500'}`}
                >
                    <Edit3 size={16} />
                </button>
                <button
                    onClick={() => onModeChange('live')}
                    className={`p-1.5 rounded ${mode === 'live' ? 'bg-[#333] text-white' : 'text-gray-500'}`}
                >
                    <Columns size={16} />
                </button>
                <button
                    onClick={() => onModeChange('preview')}
                    className={`p-1.5 rounded ${mode === 'preview' ? 'bg-[#333] text-white' : 'text-gray-500'}`}
                >
                    <Eye size={16} />
                </button>
            </div>

            <div className="flex items-center gap-2">
                {activeNoteId && (
                    <VoiceRecorderButton
                        isRecording={isRecording}
                        isLoading={isVoiceLoading}
                        disabled={isVoiceDisabled}
                        onClick={onRecordVoice}
                        title="Надиктовать текст в текущую заметку"
                    />
                )}

                {activeNoteId && (
                    <FileUploader noteId={activeNoteId} onUploadSuccess={onFileUploaded} />
                )}

                <button
                    onClick={onSave}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-emerald-400 bg-emerald-400/10 hover:bg-emerald-400/20 rounded transition-colors"
                >
                    <Save size={14} /> Сохранить
                </button>
            </div>
        </div>
    );
}