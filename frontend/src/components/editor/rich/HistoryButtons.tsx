import { Undo2, Redo2 } from 'lucide-react';
import { ToolbarButton } from './ToolbarButton';

interface HistoryButtonsProps {
    onUndo: () => void;
    onRedo: () => void;
    canUndo: boolean;
    canRedo: boolean;
}

export function HistoryButtons({ onUndo, onRedo, canUndo, canRedo }: HistoryButtonsProps) {
    return (
        <div className="flex items-center gap-0.5">
            <ToolbarButton
                onClick={onUndo}
                disabled={!canUndo}
                title="Отменить (Ctrl+Z)"
            >
                <Undo2 size={16} />
            </ToolbarButton>
            <ToolbarButton
                onClick={onRedo}
                disabled={!canRedo}
                title="Повторить (Ctrl+Y)"
            >
                <Redo2 size={16} />
            </ToolbarButton>
        </div>
    );
}