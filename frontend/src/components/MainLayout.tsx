import { useState } from 'react';
import { SidebarContainer } from './sidebar/SidebarContainer';
import { EditorContainer } from './editor/EditorContainer';
import { ChatContainer } from './chat/ChatContainer';
import { useNotes } from '../hooks/useNotes';
import { useChat } from '../hooks/useChat';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';

export function MainLayout() {
    const [isChatOpen, setIsChatOpen] = useState(false);

    const notesState = useNotes();
    const voice = useVoiceRecorder();

    const chat = useChat({
        onCreateNoteFromChat: (title, text, folder) => {
            void notesState.createNote(title, folder, text);
            notesState.setContent(text);
        }
    });

    return (
        <div className="flex h-screen bg-[#121212] text-gray-200 overflow-hidden font-sans">
            <SidebarContainer
                notesState={notesState}
                onChatVoiceStart={() => { setIsChatOpen(true); void voice.toggleRecording(); }}
            />

            <EditorContainer
                notesState={notesState}
                isChatOpen={isChatOpen}
                onToggleChat={() => setIsChatOpen(!isChatOpen)}
                voice={voice}
                addMessage={chat.addMessage}
            />

            <ChatContainer
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
                notesState={notesState}
                voice={voice}
                chat={chat}
            />
        </div>
    );
}