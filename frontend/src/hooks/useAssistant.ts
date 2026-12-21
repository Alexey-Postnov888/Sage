import { useState } from 'react';
import { request } from '../api/request';

interface SummarizeResponse {
    summary?: string;
    result?: string;
}

export function useAssistant() {
    const [isSummarizing, setIsSummarizing] = useState(false);

    const summarizeText = async (text: string): Promise<string> => {
        if (!text || text.trim().length < 10) {
            throw new Error('Текст слишком короткий для суммаризации.');
        }

        setIsSummarizing(true);
        try {
            const data = await request<SummarizeResponse>('/api/summarize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text }),
            });

            return data?.summary || data?.result || 'Не удалось получить результат.';
        } finally {
            setIsSummarizing(false);
        }
    };

    return { summarizeText, isSummarizing };
}