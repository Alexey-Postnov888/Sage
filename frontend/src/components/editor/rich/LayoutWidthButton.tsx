import { Maximize2, Minimize2 } from 'lucide-react';
import { ToolbarButton } from './ToolbarButton';

interface LayoutWidthButtonProps {
    isFullWidth: boolean;
    onToggle: () => void;
}

export function LayoutWidthButton({ isFullWidth, onToggle }: LayoutWidthButtonProps) {
    return (
        <ToolbarButton
            onClick={onToggle}
            isActive={isFullWidth}
            title={isFullWidth ? 'Узкая колонка по центру' : 'Развернуть на всю ширину'}
        >
            {isFullWidth ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </ToolbarButton>
    );
}