import { useRef } from 'react';
import { EditorContent, type Editor } from '@tiptap/react';
import { Loader2 } from 'lucide-react';
import { WidthResizeHandle } from './WidthResizeHandle';
import type { ResizeSide } from '../../../hooks/useEditorWidth';
import { useAttachmentDownload } from '../../../hooks/useAttachmentDownload';

interface RichEditorSurfaceProps {
    editor: Editor | null;
    isEmpty: boolean;
    width: number;
    isFullWidth: boolean;
    isResizing: boolean;
    onStartResize: (side: ResizeSide, clientX: number, currentWidth: number, maxWidth: number) => void;
    onResetWidth: () => void;
    onDownloadError?: (message: string) => void;
}

export function RichEditorSurface({
                                      editor,
                                      isEmpty,
                                      width,
                                      isFullWidth,
                                      isResizing,
                                      onStartResize,
                                      onResetWidth,
                                      onDownloadError,
                                  }: RichEditorSurfaceProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const columnRef = useRef<HTMLDivElement>(null);

    const { downloadingFile, handleEditorLinkClick } = useAttachmentDownload({
        onError: onDownloadError,
    });

    const handleStartResize = (side: ResizeSide) => (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        const renderedWidth = columnRef.current?.getBoundingClientRect().width ?? width;
        const containerWidth = containerRef.current?.clientWidth ?? window.innerWidth;
        const maxWidth = Math.max(480, Math.floor(containerWidth - 48));

        onStartResize(side, e.clientX, renderedWidth, maxWidth);
    };

    return (
        <div
            ref={containerRef}
            onClickCapture={handleEditorLinkClick}
            onClick={() => editor?.commands.focus()}
            className="flex-1 overflow-y-auto custom-scrollbar cursor-text relative px-6"
        >
            <div
                ref={columnRef}
                style={isFullWidth ? undefined : { maxWidth: `${width}px` }}
                className={`w-full mx-auto px-2 pb-16 relative min-h-full ${
                    isResizing ? 'transition-none' : 'transition-[max-width] duration-150'
                }`}
            >
                {!isFullWidth && (
                    <>
                        <WidthResizeHandle
                            side="left"
                            isResizing={isResizing}
                            onMouseDown={handleStartResize('left')}
                            onDoubleClick={onResetWidth}
                        />
                        <WidthResizeHandle
                            side="right"
                            isResizing={isResizing}
                            onMouseDown={handleStartResize('right')}
                            onDoubleClick={onResetWidth}
                        />
                    </>
                )}

                {isResizing && !isFullWidth && (
                    <div className="pointer-events-none select-none absolute top-0 right-2 px-2 py-0.5 rounded bg-[#1e1e1e] border border-[#333] text-[11px] font-mono text-gray-400 z-20">
                        {width}px
                    </div>
                )}

                {downloadingFile && (
                    <div className="pointer-events-none select-none fixed bottom-4 left-64 z-40 flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#1e1e1e] border border-[#333] text-xs text-gray-300 shadow-lg animate-in">
                        <Loader2 size={13} className="animate-spin text-blue-400 shrink-0" />
                        <span className="truncate max-w-xs">Скачивание: {downloadingFile}</span>
                    </div>
                )}

                {isEmpty && (
                    <span className="pointer-events-none select-none absolute top-0 left-2 text-gray-600 text-sm">
                        Начните писать... Поддерживаются # заголовки, **жирный**, - списки, &gt; цитаты
                    </span>
                )}
                <EditorContent editor={editor} className="min-h-full" />
            </div>
        </div>
    );
}