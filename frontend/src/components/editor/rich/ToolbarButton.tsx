import type { ReactNode } from 'react';

interface ToolbarButtonProps {
    onClick: () => void;
    title: string;
    isActive?: boolean;
    disabled?: boolean;
    children: ReactNode;
}

export function ToolbarButton({
                                  onClick,
                                  title,
                                  isActive = false,
                                  disabled = false,
                                  children,
                              }: ToolbarButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            title={title}
            className={`p-1.5 rounded transition-colors ${
                isActive
                    ? 'bg-[#333] text-white'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-[#2a2a2a]'
            } ${disabled ? 'opacity-30 cursor-not-allowed hover:bg-transparent' : ''}`}
        >
            {children}
        </button>
    );
}