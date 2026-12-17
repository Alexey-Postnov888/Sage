import { request } from '../request';
import type {
    CommandCapabilityId,
    CommandPayloadMap,
    CommandResponse,
    CommandResultMap,
    ExecutionResponse,
    ExecutionStatus,
} from './commandTypes';

const COMMANDS_ENDPOINT = '/api/v1/commands';
const EXECUTIONS_ENDPOINT = '/api/v1/executions';

const DEFAULT_TIMEOUT_MS = 15_000;
const INITIAL_POLL_INTERVAL_MS = 150;
const MAX_KEEPALIVE_BODY_BYTES = 60_000;

export class CommandExecutionError extends Error {
    readonly executionId: string;
    readonly capabilityId: string;
    readonly status: ExecutionStatus;

    constructor(
        message: string,
        execution: Pick<ExecutionResponse, 'id' | 'capabilityId' | 'status'>
    ) {
        super(message);
        this.name = 'CommandExecutionError';
        this.executionId = execution.id;
        this.capabilityId = execution.capabilityId;
        this.status = execution.status;
    }
}

export class CommandTimeoutError extends Error {
    readonly executionId: string;
    readonly capabilityId: string;

    constructor(executionId: string, capabilityId: string, timeoutMs: number) {
        super(`Превышено время ожидания команды "${capabilityId}" (${timeoutMs} мс).`);
        this.name = 'CommandTimeoutError';
        this.executionId = executionId;
        this.capabilityId = capabilityId;
    }
}

export interface DispatchCommandOptions {
    keepalive?: boolean;
    signal?: AbortSignal;
}

export interface PollExecutionOptions {
    timeoutMs?: number;
    initialIntervalMs?: number;
    signal?: AbortSignal;
    onStatusChange?: (status: ExecutionStatus) => void;
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
        if (signal?.aborted) {
            reject(new DOMException('Операция отменена', 'AbortError'));
            return;
        }

        const timer = window.setTimeout(() => {
            signal?.removeEventListener('abort', onAbort);
            resolve();
        }, ms);

        const onAbort = () => {
            window.clearTimeout(timer);
            reject(new DOMException('Операция отменена', 'AbortError'));
        };

        signal?.addEventListener('abort', onAbort, { once: true });
    });
}

function getNextPollInterval(attempt: number, initialIntervalMs: number): number {
    if (attempt < 5) return initialIntervalMs;
    if (attempt < 12) return Math.max(initialIntervalMs, 300);
    return Math.max(initialIntervalMs, 500);
}

export async function dispatchCommand<K extends CommandCapabilityId>(
    capabilityId: K,
    payload: CommandPayloadMap[K],
    options?: DispatchCommandOptions
): Promise<CommandResponse> {
    const body = JSON.stringify({ capabilityId, payload });
    const useKeepalive = Boolean(options?.keepalive && body.length < MAX_KEEPALIVE_BODY_BYTES);

    return request<CommandResponse>(COMMANDS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: useKeepalive,
        signal: options?.signal,
    });
}

export async function getExecution<TResult = unknown>(
    executionId: string,
    signal?: AbortSignal
): Promise<ExecutionResponse<TResult>> {
    return request<ExecutionResponse<TResult>>(`${EXECUTIONS_ENDPOINT}/${executionId}`, {
        method: 'GET',
        signal,
    });
}

export async function pollExecution<TResult = unknown>(
    executionId: string,
    capabilityId: string,
    options?: PollExecutionOptions
): Promise<TResult> {
    const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const initialIntervalMs = options?.initialIntervalMs ?? INITIAL_POLL_INTERVAL_MS;
    const deadline = Date.now() + timeoutMs;

    let attempt = 0;
    let lastStatus: ExecutionStatus | null = null;

    while (true) {
        if (options?.signal?.aborted) {
            throw new DOMException('Операция отменена', 'AbortError');
        }

        const execution = await getExecution<TResult>(executionId, options?.signal);

        if (execution.status !== lastStatus) {
            lastStatus = execution.status;
            options?.onStatusChange?.(execution.status);
        }

        if (execution.status === 'SUCCESS') {
            return execution.result as TResult;
        }

        if (execution.status === 'FAILED') {
            throw new CommandExecutionError(
                execution.error || `Команда "${capabilityId}" завершилась с ошибкой.`,
                execution
            );
        }

        if (execution.status === 'UNKNOWN') {
            throw new CommandExecutionError(
                execution.error || `Неизвестный статус выполнения команды "${capabilityId}".`,
                execution
            );
        }

        const remainingMs = deadline - Date.now();
        if (remainingMs <= 0) {
            throw new CommandTimeoutError(executionId, capabilityId, timeoutMs);
        }

        const waitMs = Math.min(getNextPollInterval(attempt, initialIntervalMs), remainingMs);
        attempt += 1;
        await delay(waitMs, options?.signal);
    }
}

export async function executeCommand<K extends CommandCapabilityId>(
    capabilityId: K,
    payload: CommandPayloadMap[K],
    options?: PollExecutionOptions
): Promise<CommandResultMap[K]> {
    const { executionId, status } = await dispatchCommand(capabilityId, payload, {
        signal: options?.signal,
    });

    options?.onStatusChange?.(status);

    if (status === 'FAILED' || status === 'UNKNOWN') {
        throw new CommandExecutionError(
            `Команда "${capabilityId}" отклонена со статусом ${status}.`,
            { id: executionId, capabilityId, status }
        );
    }

    return pollExecution<CommandResultMap[K]>(executionId, capabilityId, options);
}