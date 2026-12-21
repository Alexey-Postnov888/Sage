import { useEffect, useRef } from 'react';
import type { ChatMessage } from '../../types';
import { ChatMessageItem } from './ChatMessageItem';

interface ChatMessagesListProps {
    messages: ChatMessage[];
    emptyText?: string;
}

export function ChatMessagesList({
                                     messages,
                                     emptyText = 'Напишите сообщение, чтобы создать заметку.',
                                 }: ChatMessagesListProps) {
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    if (messages.length === 0) {
        return (
            <div className="text-gray-600 text-xs text-center mt-10">
                {emptyText}
            </div>
        );
    }

    return (
        <>
            {messages.map((msg) => (
                <ChatMessageItem key={msg.id} message={msg} />
            ))}
            <div ref={messagesEndRef} />
        </>
    );
}