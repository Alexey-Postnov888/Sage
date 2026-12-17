import { useState, useEffect, useRef } from 'react';
import { Settings } from 'lucide-react';

interface EditorHeaderProps {
    title: string;
    onRename: (newTitle: string) => void;
    onToggleChat: () => void;
    isChatOpen: boolean;
}

export function EditorHeader({ title, onRename, onToggleChat, isChatOpen }: EditorHeaderProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [value, setValue] = useState(title);
    const isSubmittedRef = useRef(false);

    useEffect(() => {
        setValue(title);
        setIsEditing(false);
        isSubmittedRef.current = false;
    }, [title]);

    const handleCommit = () => {
        if (isSubmittedRef.current) return;
        isSubmittedRef.current = true;

        const trimmed = value.trim();
        if (trimmed && trimmed !== title) {
            onRename(trimmed);
        } else {
            setValue(title);
        }
        setIsEditing(false);
    };

    const handleCancel = () => {
        if (isSubmittedRef.current) return;
        isSubmittedRef.current = true;
        setValue(title);
        setIsEditing(false);
    };

    return (
        <div className="h-12 border-b border-[#2a2a2a] flex items-center justify-between px-4 bg-[#181818]">
            {isEditing ? (
                <input
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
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
                    autoFocus
                    className="bg-transparent text-gray-200 text-sm font-medium outline-none w-full max-w-md border-b border-gray-600 pb-0.5"
                />
            ) : (
                <span
                    onClick={() => {
                        if (title) setIsEditing(true);
                    }}
                    className={`text-gray-400 text-sm font-medium px-1 py-0.5 rounded transition-colors ${
                        title ? 'cursor-pointer hover:text-gray-200 hover:bg-[#2a2a2a]' : ''
                    }`}
                >
                    {title || 'Без названия'}
                </span>
            )}
            <button
                onClick={onToggleChat}
                className={`p-1.5 rounded transition-colors ${isChatOpen ? 'bg-[#2a2a2a] text-white' : 'text-gray-500 hover:text-gray-300'}`}
                title={isChatOpen ? 'Скрыть ассистента' : 'Открыть ассистента'}
            >
                <Settings size={18} />
            </button>
        </div>
    );
}