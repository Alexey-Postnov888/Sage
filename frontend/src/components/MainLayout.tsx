import { useState } from 'react';
import { SidebarContainer } from './sidebar/SidebarContainer';
import { EditorContainer } from './editor/EditorContainer';
import { ChatContainer } from './chat/ChatContainer';
import { useNotes } from '../hooks/useNotes';
import { useChat } from '../hooks/useChat';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import { ROOT_FOLDER_NAME } from '../api/constants';

export function MainLayout() {
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [voiceChatFolder, setVoiceChatFolder] = useState<string>(ROOT_FOLDER_NAME);

    const notesState = useNotes();
    const voice = useVoiceRecorder();

    const chat = useChat({
        onCreateNoteFromChat: async (title, text, folder) => {
            const created = await notesState.createNote(title, folder, text, { select: true });
            return created !== null;
        },
    });

    const handleChatVoiceStart = async (folder: string = ROOT_FOLDER_NAME) => {
        setIsChatOpen(true);

        if (voice.activeTarget !== null) return;

        setVoiceChatFolder(folder);
        try {
            await voice.startRecording('chat');
        } catch (e) {
            setVoiceChatFolder(ROOT_FOLDER_NAME);
            const message = e instanceof Error ? e.message : 'Ошибка записи голоса.';
            chat.addMessage('assistant', message);
        }
    };

    return (
        <div className="flex h-screen bg-[#121212] text-gray-200 overflow-hidden font-sans">
            <SidebarContainer
                notesState={notesState}
                onChatVoiceStart={handleChatVoiceStart}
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
                voiceFolder={voiceChatFolder}
                onResetVoiceFolder={() => setVoiceChatFolder(ROOT_FOLDER_NAME)}
            />
        </div>
    );
}