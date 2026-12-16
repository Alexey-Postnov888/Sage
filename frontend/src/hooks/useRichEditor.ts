import { useEffect, useRef } from 'react';
import { useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { htmlToMarkdown, markdownToHtml } from '../utils/markdownConverter';

interface UseRichEditorProps {
    content: string;
    activeNoteId: string | null;
    onChangeContent: (markdown: string) => void;
}

export function useRichEditor({
                                  content,
                                  activeNoteId,
                                  onChangeContent,
                              }: UseRichEditorProps): Editor | null {
    const lastMarkdownRef = useRef<string>(content);
    const lastNoteIdRef = useRef<string | null>(activeNoteId);
    const isSyncingRef = useRef(false);
    const onChangeRef = useRef(onChangeContent);

    useEffect(() => {
        onChangeRef.current = onChangeContent;
    });

    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                heading: { levels: [1, 2, 3] },
                link: {
                    openOnClick: false,
                },
            }),
        ],
        content: markdownToHtml(content),
        shouldRerenderOnTransaction: true,
        editorProps: {
            attributes: {
                class: 'rich-editor-content outline-none min-h-full',
            },
        },
        onUpdate: ({ editor: currentEditor }) => {
            if (isSyncingRef.current) return;

            const nextMarkdown = htmlToMarkdown(currentEditor.getHTML());
            if (nextMarkdown === lastMarkdownRef.current) return;

            lastMarkdownRef.current = nextMarkdown;
            onChangeRef.current(nextMarkdown);
        },
    });

    useEffect(() => {
        if (!editor) return;

        const isNoteChanged = activeNoteId !== lastNoteIdRef.current;
        if (!isNoteChanged && content === lastMarkdownRef.current) return;

        isSyncingRef.current = true;
        try {
            lastNoteIdRef.current = activeNoteId;
            lastMarkdownRef.current = content;
            editor.commands.setContent(markdownToHtml(content));
        } finally {
            isSyncingRef.current = false;
        }
    }, [editor, content, activeNoteId]);

    return editor;
}