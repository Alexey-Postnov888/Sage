import { useState } from 'react';
import { filesApi, ocrApi } from '../api/contentService';
import type { UploadedFileData } from '../api/contentService';

export interface UseOcrResult {
    isOcrLoading: boolean;
    recognizeFile: (file: File, noteId: string) => Promise<string | null>;
    uploadAndRecognize: (file: File, noteId: string) => Promise<{ fileData: UploadedFileData; text: string | null }>;
}

const OCR_SUPPORTED_EXTENSIONS = ['jpeg', 'jpg', 'png', 'pdf'];

export function useOcr(): UseOcrResult {
    const [isOcrLoading, setIsOcrLoading] = useState(false);

    const uploadAndRecognize = async (file: File, noteId: string) => {
        const extension = file.name.split('.').pop()?.toLowerCase() || '';
        const isOcrSupported = OCR_SUPPORTED_EXTENSIONS.includes(extension);

        setIsOcrLoading(true);
        try {
            await filesApi.upload(noteId, file);

            const allFiles = await filesApi.getAllFilesInfo();
            const noteFiles = allFiles
                .filter((f) => f.noteId === noteId)
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

            const uploaded = noteFiles[0];
            if (!uploaded) {
                return { fileData: null as unknown as UploadedFileData, text: null };
            }

            const fileData: UploadedFileData = {
                id: uploaded.id,
                filename: `${uploaded.filename}.${uploaded.extension}`,
                bucket: uploaded.bucket,
                key: uploaded.key,
                extension: uploaded.extension,
            };

            let recognizedText: string | null = null;

            if (isOcrSupported) {
                recognizedText = await ocrApi.recognize({
                    noteId,
                    fileId: uploaded.id,
                    bucketName: uploaded.bucket,
                    objectKey: uploaded.key,
                });
            }

            return { fileData, text: recognizedText };
        } finally {
            setIsOcrLoading(false);
        }
    };

    const recognizeFile = async (file: File, noteId: string): Promise<string | null> => {
        const { text } = await uploadAndRecognize(file, noteId);
        return text;
    };

    return { isOcrLoading, recognizeFile, uploadAndRecognize };
}