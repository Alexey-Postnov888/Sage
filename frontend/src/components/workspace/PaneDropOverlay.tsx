import { Plus } from 'lucide-react';
import type { PaneDropZone } from '../../hooks/usePaneNoteDrop';

interface PaneDropOverlayProps {
    zone: PaneDropZone;
}

const ZONE_CONFIG: Record<
    Exclude<PaneDropZone, 'tab' | null>,
    { positionClass: string; title: string; subtitle?: string }
> = {
    left: {
        positionClass: 'inset-y-2 left-2 w-[calc(50%-0.75rem)]',
        title: 'Открыть слева',
    },
    right: {
        positionClass: 'inset-y-2 right-2 w-[calc(50%-0.75rem)]',
        title: 'Открыть справа',
    },
    top: {
        positionClass: 'inset-x-2 top-2 h-[calc(50%-0.75rem)]',
        title: 'Открыть сверху',
    },
    bottom: {
        positionClass: 'inset-x-2 bottom-2 h-[calc(50%-0.75rem)]',
        title: 'Открыть снизу',
    },
    center: {
        positionClass: 'inset-3',
        title: 'Открыть в новой вкладке',
        subtitle: 'Текущая заметка останется открытой',
    },
};

export function PaneDropOverlay({ zone }: PaneDropOverlayProps) {
    if (!zone || zone === 'tab') return null;

    const config = ZONE_CONFIG[zone];

    return (
        <div
            className={`pointer-events-none absolute z-30 flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-blue-400/70 bg-blue-500/15 backdrop-blur-[2px] px-3 transition-all duration-100 ${config.positionClass}`}
        >
            <div className="w-10 h-10 rounded-full bg-blue-500/20 border border-blue-400/40 flex items-center justify-center text-blue-300 shadow-lg">
                <Plus size={20} />
            </div>
            <div className="text-center">
                <p className="text-xs font-medium text-blue-100">{config.title}</p>
                {config.subtitle && (
                    <p className="text-[11px] text-blue-200/70 mt-0.5">{config.subtitle}</p>
                )}
            </div>
        </div>
    );
}