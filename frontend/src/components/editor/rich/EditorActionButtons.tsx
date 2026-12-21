import { FileUploader } from '../../common/FileUploader';
import { VoiceRecorderButton } from '../../common/VoiceRecorderButton';
import { SaveStatusButton } from './SaveStatusButton';
import type { SaveStatus } from '../../../hooks/useAutoSave';

interface EditorActionButtonsProps {
    activeNoteId: string | null;
    saveStatus: SaveStatus;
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
                                        saveStatus,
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

            <SaveStatusButton status={saveStatus} onSave={onSave} />
        </div>
    );
}