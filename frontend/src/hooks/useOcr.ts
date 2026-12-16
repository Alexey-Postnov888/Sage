import { useState } from 'react';
import { OCR_SUPPORTED_EXTENSIONS } from '../api/constants';
import { filesApi, ocrApi, type UploadedFileData } from '../api/contentService';
import { formatFilename, normalizeExtension } from '../utils/fileNameUtils';

export interface UploadAndRecognizeResult {
    fileData: UploadedFileData | null;
    text: string | null;
    isOcrSupported: boolean;
    ocrError: string | null;
}

export interface UseOcrResult {
    isOcrLoading: boolean;
    uploadAndRecognize: (file: File, noteId: string) => Promise<UploadAndRecognizeResult>;
}

export function buildAttachmentMarkdown(fileData: UploadedFileData, recognizedText: string | null): string {
    const downloadUrl = `/api/files/download/${fileData.id}`;
    let markdown = `📎 [Скачать файл: ${fileData.filename}](${downloadUrl})`;

    if (recognizedText) {
        markdown += `\n\n### 📝 Распознанный текст:\n${recognizedText}`;
    }

    return markdown;
}

export function useOcr(): UseOcrResult {
    const [isOcrLoading, setIsOcrLoading] = useState(false);

    const uploadAndRecognize = async (file: File, noteId: string): Promise<UploadAndRecognizeResult> => {
        setIsOcrLoading(true);
        try {
            await filesApi.upload(noteId, file);

            const allFiles = await filesApi.getAllFilesInfo();
            const noteFiles = allFiles
                .filter((f) => f.noteId === noteId)
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

            const uploaded = noteFiles[0];
            if (!uploaded) {
                return {
                    fileData: null,
                    text: null,
                    isOcrSupported: false,
                    ocrError: null,
                };
            }

            const fallbackExt = file.name.includes('.') ? file.name.split('.').pop() : '';
            const normalizedExt = normalizeExtension(uploaded.extension || fallbackExt);
            const isOcrSupported = (OCR_SUPPORTED_EXTENSIONS as readonly string[]).includes(normalizedExt);

            const fileData: UploadedFileData = {
                id: uploaded.id,
                filename: formatFilename(uploaded.filename || file.name, normalizedExt),
                bucket: uploaded.bucket,
                key: uploaded.key,
                extension: normalizedExt,
            };

            let recognizedText: string | null = null;
            let ocrError: string | null = null;

            if (isOcrSupported) {
                try {
                    recognizedText = await ocrApi.recognize({
                        noteId,
                        fileId: uploaded.id,
                        bucketName: uploaded.bucket,
                        objectKey: uploaded.key,
                    });
                } catch (error: unknown) {
                    ocrError = error instanceof Error ? error.message : 'Ошибка при распознавании текста.';
                }
            }

            return {
                fileData,
                text: recognizedText,
                isOcrSupported,
                ocrError,
            };
        } finally {
            setIsOcrLoading(false);
        }
    };

    return { isOcrLoading, uploadAndRecognize };
}