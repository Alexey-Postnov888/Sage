import { useRef, useState } from 'react';
import type { ChatMessage } from '../types';
import { ROOT_FOLDER_NAME } from '../api/constants';

interface UseChatProps {
    onCreateNoteFromChat: (title: string, content: string, folder: string) => Promise<boolean>;
}

export interface UseChatResult {
    messages: ChatMessage[];
    sendMessage: (text: string, folder?: string) => Promise<void>;
    addMessage: (role: 'user' | 'assistant', text: string) => void;
}

export function useChat({ onCreateNoteFromChat }: UseChatProps): UseChatResult {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const nextIdRef = useRef(1);

    const addMessage = (role: 'user' | 'assistant', text: string) => {
        const id = nextIdRef.current++;
        setMessages((prev) => [...prev, { id, role, text }]);
    };

    const sendMessage = async (text: string, folder: string = ROOT_FOLDER_NAME) => {
        const trimmed = text.trim();
        if (!trimmed) return;

        addMessage('user', trimmed);
        const title = trimmed.length > 20 ? `${trimmed.substring(0, 20)}...` : trimmed;

        const created = await onCreateNoteFromChat(title, trimmed, folder);
        if (created) {
            addMessage('assistant', 'Заметка создана.');
        } else {
            addMessage('assistant', 'Не удалось создать заметку.');
        }
    };

    return { messages, sendMessage, addMessage };
}