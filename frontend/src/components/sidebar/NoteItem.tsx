import { useEffect, useRef, useState, type DragEvent, type MouseEvent } from 'react';
import { FileText } from 'lucide-react';

interface NoteItemProps {
    title: string;
    isActive: boolean;
    isRenaming: boolean;
    isDragging: boolean;
    onClick: (e: MouseEvent) => void;
    onMiddleClick: () => void;
    onContextMenu: (e: MouseEvent) => void;
    onStartRename: () => void;
    onRename: (newTitle: string) => void;
    onCancelRename: () => void;
    onDragStart: (e: DragEvent) => void;
    onDragEnd: () => void;
}

export function NoteItem({
                             title,
                             isActive,
                             isRenaming,
                             isDragging,
                             onClick,
                             onMiddleClick,
                             onContextMenu,
                             onStartRename,
                             onRename,
                             onCancelRename,
                             onDragStart,
                             onDragEnd,
                         }: NoteItemProps) {
    const [editValue, setEditValue] = useState(title);
    const isSubmittedRef = useRef(false);

    useEffect(() => {
        setEditValue(title);
        if (isRenaming) {
            isSubmittedRef.current = false;
        }
    }, [title, isRenaming]);

    const handleCommit = () => {
        if (isSubmittedRef.current) return;
        isSubmittedRef.current = true;

        const trimmed = editValue.trim();
        if (trimmed && trimmed !== title) {
            onRename(trimmed);
        } else {
            setEditValue(title);
        }
        onCancelRename();
    };

    const handleCancel = () => {
        if (isSubmittedRef.current) return;
        isSubmittedRef.current = true;
        setEditValue(title);
        onCancelRename();
    };

    if (isRenaming) {
        return (
            <div className="flex items-center gap-2 px-2 py-1" onClick={(e) => e.stopPropagation()}>
                <FileText size={14} className="text-gray-600 shrink-0" />
                <input
                    autoFocus
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onFocus={(e) => {
                        isSubmittedRef.current = false;
                        e.currentTarget.select();
                    }}
                    onBlur={handleCommit}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCommit();
                        } else if (e.key === 'Escape') {
                            e.preventDefault();
                            handleCancel();
                        }
                    }}
                    className="bg-[#121212] border border-gray-600 text-gray-200 text-sm px-1 py-0.5 rounded outline-none w-full"
                />
            </div>
        );
    }

    return (
        <div
            draggable
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            className={`flex items-center gap-2 px-2 py-1.5 rounded-sm cursor-pointer select-none text-sm transition-colors
        ${isActive ? 'bg-[#2a2a2a] text-gray-200 font-medium' : 'text-gray-500 hover:bg-[#1e1e1e] hover:text-gray-300'}
        ${isDragging ? 'opacity-40' : ''}`}
            onClick={onClick}
            onAuxClick={(e) => {
                if (e.button === 1) {
                    e.preventDefault();
                    onMiddleClick();
                }
            }}
            onContextMenu={onContextMenu}
            onDoubleClick={onStartRename}
        >
            <FileText size={14} className={`shrink-0 ${isActive ? 'text-gray-400' : 'text-gray-600'}`} />
            <span className="truncate">{title}</span>
        </div>
    );
}