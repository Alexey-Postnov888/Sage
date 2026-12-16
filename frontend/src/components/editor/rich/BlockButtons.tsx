import type { Editor } from '@tiptap/react';
import { List, ListOrdered, Quote, FileCode, Minus } from 'lucide-react';
import { ToolbarButton } from './ToolbarButton';

interface BlockButtonsProps {
    editor: Editor | null;
}

export function BlockButtons({ editor }: BlockButtonsProps) {
    if (!editor) return null;

    return (
        <div className="flex items-center gap-0.5">
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                isActive={editor.isActive('bulletList')}
                title="Маркированный список (- )"
            >
                <List size={16} />
            </ToolbarButton>
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                isActive={editor.isActive('orderedList')}
                title="Нумерованный список (1. )"
            >
                <ListOrdered size={16} />
            </ToolbarButton>
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                isActive={editor.isActive('blockquote')}
                title="Цитата (> )"
            >
                <Quote size={16} />
            </ToolbarButton>
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleCodeBlock().run()}
                isActive={editor.isActive('codeBlock')}
                title="Блок кода"
            >
                <FileCode size={16} />
            </ToolbarButton>
            <ToolbarButton
                onClick={() => editor.chain().focus().setHorizontalRule().run()}
                title="Разделитель (---)"
            >
                <Minus size={16} />
            </ToolbarButton>
        </div>
    );
}