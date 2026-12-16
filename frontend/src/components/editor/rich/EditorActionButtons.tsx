import { Save } from 'lucide-react';
import { FileUploader } from '../../common/FileUploader';
import { VoiceRecorderButton } from '../../common/VoiceRecorderButton';

interface EditorActionButtonsProps {
    activeNoteId: string | null;
    onSave: () => void;
    onUploadFile: (file: File) => void;
    isFileUploading: boolean;
    onRecordVoice: () => void;
    isRecording: boolean;
    isVoiceLoading: boolean;
    isVoiceDisabled: boolean;
}

export function EditorActionButtons({
                                        activeNoteId,
                                        onSave,
                                        onUploadFile,
                                        isFileUploading,
                                        onRecordVoice,
                                        isRecording,
                                        isVoiceLoading,
                                        isVoiceDisabled,
                                    }: EditorActionButtonsProps) {
    return (
        <div className="flex items-center gap-1.5 shrink-0">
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
                <FileUploader
                    onSelectFile={onUploadFile}
                    isLoading={isFileUploading}
                    responsiveLabel
                />
            )}

            <button
                type="button"
                onClick={onSave}
                className="flex items-center gap-1.5 px-2 @3xl:px-3 py-1.5 text-xs font-medium text-emerald-400 bg-emerald-400/10 hover:bg-emerald-400/20 rounded transition-colors whitespace-nowrap"
                title="Сохранить заметку"
            >
                <Save size={14} />
                <span className="hidden @3xl:inline">Сохранить</span>
            </button>
        </div>
    );
}