import { filesApi } from '../api/contentService';
import {
    extractFileIdFromDownloadUrl,
    formatFilename,
    getExtensionFromMimeType,
    hasFileExtension,
    parseContentDispositionFilename,
} from './fileNameUtils';

async function resolveFilename(
    url: string,
    headers: Headers,
    fallbackName?: string | null
): Promise<string> {
    const headerName = parseContentDispositionFilename(headers.get('Content-Disposition'));
    if (headerName && hasFileExtension(headerName)) {
        return headerName;
    }

    if (fallbackName && hasFileExtension(fallbackName)) {
        return fallbackName;
    }

    const fileId = extractFileIdFromDownloadUrl(url);
    if (fileId) {
        try {
            const allFiles = await filesApi.getAllFilesInfo();
            const fileInfo = allFiles.find((f) => f.id === fileId);
            if (fileInfo) {
                const resolvedFromInfo = formatFilename(fileInfo.filename, fileInfo.extension);
                if (hasFileExtension(resolvedFromInfo)) {
                    return resolvedFromInfo;
                }
            }
        } catch {
            // если метаданные недоступны, используем запасные источники имени
        }
    }

    const baseName = headerName || fallbackName || fileId || 'download';
    const mimeExtension = getExtensionFromMimeType(headers.get('Content-Type'));
    return formatFilename(baseName, mimeExtension);
}

export async function downloadAttachmentFile(
    url: string,
    fallbackName?: string | null
): Promise<string> {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Не удалось скачать файл (код ${response.status}).`);
    }

    const [blob, filename] = await Promise.all([
        response.blob(),
        resolveFilename(url, response.headers, fallbackName),
    ]);

    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    link.style.display = 'none';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => {
        URL.revokeObjectURL(objectUrl);
    }, 1000);

    return filename;
}