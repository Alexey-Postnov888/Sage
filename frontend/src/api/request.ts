export async function request<T = void>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, init);

    if (!res.ok) {
        let errorText = '';
        try {
            errorText = await res.text();
        } catch {
            errorText = '';
        }
        throw new Error(`Запрос ${url} завершился с ошибкой ${res.status}${errorText ? `: ${errorText}` : ''}`);
    }

    if (res.status === 204) {
        return undefined as T;
    }

    const text = await res.text();
    if (!text) {
        return undefined as T;
    }

    const contentType = res.headers.get('Content-Type') || '';
    if (contentType.includes('application/json')) {
        return JSON.parse(text) as T;
    }

    return text as unknown as T;
}