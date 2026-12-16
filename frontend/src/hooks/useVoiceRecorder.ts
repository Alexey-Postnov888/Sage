import { useRef, useState } from 'react';

export type VoiceTarget = 'chat' | 'editor';

export interface UseVoiceRecorderResult {
    isRecording: boolean;
    isRecognizing: boolean;
    activeTarget: VoiceTarget | null;
    startRecording: (target: VoiceTarget) => Promise<void>;
    stopAndRecognize: () => Promise<string>;
}

export function useVoiceRecorder(): UseVoiceRecorderResult {
    const [isRecording, setIsRecording] = useState(false);
    const [isRecognizing, setIsRecognizing] = useState(false);
    const [activeTarget, setActiveTarget] = useState<VoiceTarget | null>(null);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<BlobPart[]>([]);

    const startRecording = async (target: VoiceTarget): Promise<void> => {
        if (isRecording || isRecognizing) return;

        try {
            audioChunksRef.current = [];

            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    audioChunksRef.current.push(e.data);
                }
            };

            mediaRecorder.start();
            setActiveTarget(target);
            setIsRecording(true);
        } catch {
            setIsRecording(false);
            setActiveTarget(null);
            throw new Error('Нет доступа к микрофону.');
        }
    };

    const stopAndRecognize = (): Promise<string> => {
        return new Promise((resolve, reject) => {
            const recorder = mediaRecorderRef.current;

            if (!recorder || recorder.state !== 'recording') {
                setIsRecording(false);
                setActiveTarget(null);
                resolve('');
                return;
            }

            recorder.onstop = async () => {
                const stream = recorder.stream;
                if (stream) {
                    stream.getTracks().forEach((track) => track.stop());
                }

                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                setIsRecording(false);

                if (audioBlob.size < 1000) {
                    setActiveTarget(null);
                    resolve('');
                    return;
                }

                setIsRecognizing(true);

                try {
                    const formData = new FormData();
                    formData.append('file', audioBlob, 'audio.webm');

                    const res = await fetch('/api/voice/recognize', {
                        method: 'POST',
                        body: formData,
                    });

                    if (!res.ok) {
                        throw new Error(`Сервис распознавания вернул ${res.status}`);
                    }

                    const rawText = await res.text();
                    let text = rawText;

                    try {
                        const data = JSON.parse(rawText);
                        text = data.text || data.transcription || rawText;
                    } catch {
                        // ответ не JSON — используем как есть
                    }

                    resolve(typeof text === 'string' ? text : '');
                } catch (error) {
                    reject(error);
                } finally {
                    setIsRecognizing(false);
                    setActiveTarget(null);
                }
            };

            recorder.stop();
        });
    };

    return {
        isRecording,
        isRecognizing,
        activeTarget,
        startRecording,
        stopAndRecognize,
    };
}