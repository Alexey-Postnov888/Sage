import { FilePlus2, FileText } from 'lucide-react';
import type { Note } from '../../types';

interface EmptyTabViewProps {
    notes: Note[];
    onSelectNote: (noteId: string) => void;
    onCreateNote: () => void;
}

export function EmptyTabView({ notes, onSelectNote, onCreateNote }: EmptyTabViewProps) {
    const recentNotes = notes.slice(0, 8);

    return (
        <div className="flex-1 min-h-0 bg-[#121212] flex flex-col items-center justify-center p-6 overflow-y-auto custom-scrollbar">
            <div className="w-full max-w-sm flex flex-col items-center gap-4">
                <div className="text-center">
                    <p className="text-sm font-medium text-gray-300">Новая вкладка</p>
                    <p className="text-xs text-gray-500 mt-1">
                        Выберите заметку слева, перетащите её сюда или создайте новую
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onCreateNote}
                    className="flex items-center gap-2 px-4 py-2 rounded-md text-xs font-medium bg-[#1e1e1e] hover:bg-[#282828] border border-[#2f2f2f] text-gray-200 transition-colors"
                >
                    <FilePlus2 size={14} className="text-blue-400" />
                    Создать новую заметку
                </button>

                {recentNotes.length > 0 && (
                    <div className="w-full mt-2 pt-4 border-t border-[#222]">
                        <p className="text-[11px] uppercase tracking-wider text-gray-600 mb-2 px-2">
                            Заметки
                        </p>
                        <div className="space-y-0.5">
                            {recentNotes.map((note) => (
                                <button
                                    key={note.id}
                                    type="button"
                                    onClick={() => onSelectNote(note.id)}
                                    className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded text-xs text-gray-400 hover:text-gray-200 hover:bg-[#1c1c1c] transition-colors text-left"
                                >
                                    <span className="flex items-center gap-2 min-w-0">
                                        <FileText size={13} className="text-gray-600 shrink-0" />
                                        <span className="truncate">{note.title}</span>
                                    </span>
                                    <span className="text-[11px] text-gray-600 shrink-0">
                                        {note.folder}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}