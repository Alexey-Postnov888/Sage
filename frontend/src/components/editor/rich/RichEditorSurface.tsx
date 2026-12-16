import { useRef } from 'react';
import { EditorContent, type Editor } from '@tiptap/react';
import { WidthResizeHandle } from './WidthResizeHandle';
import type { ResizeSide } from '../../../hooks/useEditorWidth';

interface RichEditorSurfaceProps {
    editor: Editor | null;
    isEmpty: boolean;
    width: number;
    isFullWidth: boolean;
    isResizing: boolean;
    onStartResize: (side: ResizeSide, clientX: number, currentWidth: number, maxWidth: number) => void;
    onResetWidth: () => void;
}

export function RichEditorSurface({
                                      editor,
                                      isEmpty,
                                      width,
                                      isFullWidth,
                                      isResizing,
                                      onStartResize,
                                      onResetWidth,
                                  }: RichEditorSurfaceProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const columnRef = useRef<HTMLDivElement>(null);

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