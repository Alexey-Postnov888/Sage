const DOWNLOAD_URL_PREFIXES = ['/api/v1/files/download/', '/api/files/download/'] as const;

const MIME_TO_EXTENSION: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/svg+xml': 'svg',
    'application/pdf': 'pdf',
    'text/plain': 'txt',
    'text/markdown': 'md',
    'text/csv': 'csv',
    'application/json': 'json',
    'application/zip': 'zip',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'application/vnd.ms-excel': 'xls',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
};

export function normalizeExtension(extension?: string | null): string {
    if (!extension) return '';
    return extension.trim().replace(/^\.+/, '').toLowerCase();
}

export function sanitizeFilename(name: string): string {
    return name
        .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
        .trim();
}

export function hasFileExtension(filename: string): boolean {
    const trimmed = filename.trim();
    const lastDot = trimmed.lastIndexOf('.');
    return lastDot > 0 && lastDot < trimmed.length - 1;
}

export function formatFilename(filename: string, extension?: string | null): string {
    const cleanName = sanitizeFilename(filename) || 'file';
    const cleanExt = normalizeExtension(extension);

    if (!cleanExt) return cleanName;

    const suffix = `.${cleanExt}`;
    return cleanName.toLowerCase().endsWith(suffix)
        ? cleanName
        : `${cleanName}${suffix}`;
}

export function isAttachmentDownloadUrl(href?: string | null): boolean {
    if (!href) return false;
    return DOWNLOAD_URL_PREFIXES.some(
        (prefix) => href.startsWith(prefix) || href.includes(prefix)
    );
}

export function extractFileIdFromDownloadUrl(href: string): string | null {
    for (const prefix of DOWNLOAD_URL_PREFIXES) {
        const index = href.indexOf(prefix);
        if (index === -1) continue;

        const rest = href.slice(index + prefix.length);
        const id = rest.split(/[?#]/)[0]?.trim();
        if (id) return id;
    }

    return null;
}

export function extractFilenameFromLinkText(text?: string | null): string | null {
    if (!text) return null;
    const cleaned = text
        .replace(/^📎\s*/, '')
        .replace(/^Скачать файл:\s*/i, '')
        .trim();

    return cleaned ? sanitizeFilename(cleaned) : null;
}

export function parseContentDispositionFilename(header: string | null): string | null {
    if (!header) return null;

    const utf8Match = header.match(/filename\*\s*=\s*(?:UTF-8''|utf-8'')([^;]+)/i);
    if (utf8Match?.[1]) {
        try {
            const decoded = decodeURIComponent(utf8Match[1].trim().replace(/^["']|["']$/g, ''));
            if (decoded) return sanitizeFilename(decoded);
        } catch {
            // пробуем обычный параметр filename
        }
    }

    const regularMatch = header.match(/filename\s*=\s*("([^"]+)"|([^;]+))/i);
    const rawName = regularMatch?.[2] || regularMatch?.[3];
    if (rawName) {
        const cleaned = sanitizeFilename(rawName.trim());
        if (cleaned) return cleaned;
    }

    return null;
}

export function getExtensionFromMimeType(contentType: string | null): string {
    if (!contentType) return '';
    const mime = contentType.split(';')[0]?.trim().toLowerCase() || '';
    return MIME_TO_EXTENSION[mime] || '';
}