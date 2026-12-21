import type { Editor } from '@tiptap/react';
import { Heading1, Heading2, Heading3, Bold, Italic, Strikethrough, Code } from 'lucide-react';
import { ToolbarButton } from './ToolbarButton';

interface FormattingButtonsProps {
    editor: Editor | null;
}

export function FormattingButtons({ editor }: FormattingButtonsProps) {
    if (!editor) return null;

    return (
        <div className="flex items-center gap-0.5">
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                isActive={editor.isActive('heading', { level: 1 })}
                title="Заголовок 1 (# )"
            >
                <Heading1 size={16} />
            </ToolbarButton>
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                isActive={editor.isActive('heading', { level: 2 })}
                title="Заголовок 2 (## )"
            >
                <Heading2 size={16} />
            </ToolbarButton>
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                isActive={editor.isActive('heading', { level: 3 })}
                title="Заголовок 3 (### )"
            >
                <Heading3 size={16} />
            </ToolbarButton>

            <div className="w-px h-4 bg-[#2a2a2a] mx-1" />

            <ToolbarButton
                onClick={() => editor.chain().focus().toggleBold().run()}
                isActive={editor.isActive('bold')}
                title="Жирный (Ctrl+B)"
            >
                <Bold size={16} />
            </ToolbarButton>
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleItalic().run()}
                isActive={editor.isActive('italic')}
                title="Курсив (Ctrl+I)"
            >
                <Italic size={16} />
            </ToolbarButton>
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleStrike().run()}
                isActive={editor.isActive('strike')}
                title="Зачеркнутый (~~текст~~)"
            >
                <Strikethrough size={16} />
            </ToolbarButton>
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleCode().run()}
                isActive={editor.isActive('code')}
                title="Инлайн-код (`код`)"
            >
                <Code size={16} />
            </ToolbarButton>
        </div>
    );
}