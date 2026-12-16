import { useState } from 'react';
import { OCR_SUPPORTED_EXTENSIONS } from '../api/constants';
import { filesApi, ocrApi, type UploadedFileData } from '../api/contentService';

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

const formatFilename = (filename: string, extension: string): string => {
    if (!extension) return filename;
    const suffix = `.${extension}`;
    return filename.toLowerCase().endsWith(suffix.toLowerCase()) ? filename : `${filename}${suffix}`;
};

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

            const normalizedExt = (uploaded.extension || file.name.split('.').pop() || '').toLowerCase();
            const isOcrSupported = (OCR_SUPPORTED_EXTENSIONS as readonly string[]).includes(normalizedExt);

            const fileData: UploadedFileData = {
                id: uploaded.id,
                filename: formatFilename(uploaded.filename, uploaded.extension),
                bucket: uploaded.bucket,
                key: uploaded.key,
                extension: uploaded.extension,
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