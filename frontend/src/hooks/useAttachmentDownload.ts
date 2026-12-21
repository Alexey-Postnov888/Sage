import { useCallback, useRef, useState, type MouseEvent } from 'react';
import { downloadAttachmentFile } from '../utils/fileDownloader';
import { extractFilenameFromLinkText, isAttachmentDownloadUrl } from '../utils/fileNameUtils';

interface UseAttachmentDownloadProps {
    onError?: (message: string) => void;
}

export function useAttachmentDownload({ onError }: UseAttachmentDownloadProps = {}) {
    const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
    const isDownloadingRef = useRef(false);

    const handleEditorLinkClick = useCallback(
        (e: MouseEvent): void => {
            if (!(e.target instanceof HTMLElement)) return;

            const anchor = e.target.closest('a');
            if (!anchor) return;

            const href = anchor.getAttribute('href');
            if (!href) return;

            if (isAttachmentDownloadUrl(href)) {
                e.preventDefault();
                e.stopPropagation();
                e.nativeEvent.stopPropagation();

                if (isDownloadingRef.current) return;

                const fallbackName = extractFilenameFromLinkText(anchor.textContent);
                isDownloadingRef.current = true;
                setDownloadingFile(fallbackName || 'файл');

                void downloadAttachmentFile(href, fallbackName)
                    .catch((error: unknown) => {
                        const message =
                            error instanceof Error ? error.message : 'Не удалось скачать файл.';
                        onError?.(message);
                    })
                    .finally(() => {
                        isDownloadingRef.current = false;
                        setDownloadingFile(null);
                    });

                return;
            }

            if ((e.ctrlKey || e.metaKey) && /^https?:\/\//i.test(href)) {
                e.preventDefault();
                e.stopPropagation();
                e.nativeEvent.stopPropagation();
                window.open(href, '_blank', 'noopener,noreferrer');
                return;
            }

            e.preventDefault();
        },
        [onError]
    );

    return {
        downloadingFile,
        handleEditorLinkClick,
    };
}