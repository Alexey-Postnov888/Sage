import { Eye, Columns, Edit3, Save, Undo2, Redo2 } from 'lucide-react';
import { FileUploader } from '../common/FileUploader';
import { VoiceRecorderButton } from '../common/VoiceRecorderButton';

export type EditorMode = 'edit' | 'live' | 'preview';

interface EditorToolbarProps {
    mode: EditorMode;
    onModeChange: (mode: EditorMode) => void;
    activeNoteId: string | null;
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

export function EditorToolbar({
                                  mode,
                                  onModeChange,
                                  activeNoteId,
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
                              }: EditorToolbarProps) {
    return (
        <div className="flex justify-between items-center mb-2">
            <div className="flex items-center gap-1">
                <button
                    onClick={() => onModeChange('edit')}
                    className={`p-1.5 rounded ${mode === 'edit' ? 'bg-[#333] text-white' : 'text-gray-500 hover:text-gray-300'}`}
                    title="Режим редактирования"
                >
                    <Edit3 size={16} />
                </button>
                <button
                    onClick={() => onModeChange('live')}
                    className={`p-1.5 rounded ${mode === 'live' ? 'bg-[#333] text-white' : 'text-gray-500 hover:text-gray-300'}`}
                    title="Редактор и просмотр"
                >
                    <Columns size={16} />
                </button>
                <button
                    onClick={() => onModeChange('preview')}
                    className={`p-1.5 rounded ${mode === 'preview' ? 'bg-[#333] text-white' : 'text-gray-500 hover:text-gray-300'}`}
                    title="Предпросмотр"
                >
                    <Eye size={16} />
                </button>

                <div className="w-px h-4 bg-[#2a2a2a] mx-1" />

                <button
                    onClick={onUndo}
                    disabled={!canUndo}
                    className="p-1.5 rounded text-gray-400 hover:text-gray-200 hover:bg-[#2a2a2a] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Отменить (Ctrl+Z)"
                >
                    <Undo2 size={16} />
                </button>
                <button
                    onClick={onRedo}
                    disabled={!canRedo}
                    className="p-1.5 rounded text-gray-400 hover:text-gray-200 hover:bg-[#2a2a2a] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Повторить (Ctrl+Y)"
                >
                    <Redo2 size={16} />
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
                    <FileUploader onSelectFile={onUploadFile} isLoading={isFileUploading} />
                )}

                <button
                    onClick={onSave}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-emerald-400 bg-emerald-400/10 hover:bg-emerald-400/20 rounded transition-colors"
                    title="Сохранить заметку"
                >
                    <Save size={14} /> Сохранить
                </button>
            </div>
        </div>
    );
}