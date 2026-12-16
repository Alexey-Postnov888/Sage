import { useState } from 'react';
import type { ChatMessage } from '../types';

interface UseChatProps {
    onCreateNoteFromChat: (title: string, content: string, folder: string) => void;
}

export interface UseChatResult {
    messages: ChatMessage[];
    sendMessage: (text: string, folder?: string) => void;
    addMessage: (role: 'user' | 'assistant', text: string) => void;
}

export function useChat({ onCreateNoteFromChat }: UseChatProps): UseChatResult {
    const [messages, setMessages] = useState<ChatMessage[]>([]);

    const addMessage = (role: 'user' | 'assistant', text: string) => {
        setMessages((prev) => [...prev, { id: Date.now(), role, text }]);
    };

    const sendMessage = (text: string, folder: string = 'root') => {
        const trimmed = text.trim();
        if (!trimmed) return;

        addMessage('user', trimmed);
        const title = trimmed.length > 20 ? trimmed.substring(0, 20) + '...' : trimmed;
        onCreateNoteFromChat(title, trimmed, folder);
        setTimeout(() => addMessage('assistant', 'Заметка создана.'), 500);
    };

    return { messages, sendMessage, addMessage };
}