import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Check,
    Download,
    Puzzle,
    RefreshCw,
    Search,
    Server,
    Trash2,
    X,
} from 'lucide-react';
import {
    pluginApi,
    type PluginDetails,
    type PluginInstanceStatus,
} from '../../api/v1';

const INSTALLED_STORAGE_KEY = 'sage_installed_plugins';

interface PluginsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

function readInstalledIds(): string[] {
    try {
        const raw = localStorage.getItem(INSTALLED_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw) as unknown;
        return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
    } catch {
        return [];
    }
}

function writeInstalledIds(ids: string[]): void {
    try {
        localStorage.setItem(INSTALLED_STORAGE_KEY, JSON.stringify(ids));
    } catch {
        // игнорируем ошибки localStorage
    }
}

function getStatusBadgeClass(status: PluginInstanceStatus): string {
    switch (status) {
        case 'ACTIVE':
            return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
        case 'STARTING':
            return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
        case 'UNAVAILABLE':
            return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
        case 'STOPPED':
        default:
            return 'bg-gray-500/15 text-gray-300 border-gray-500/30';
    }
}

export function PluginsModal({ isOpen, onClose }: PluginsModalProps) {
    const [plugins, setPlugins] = useState<PluginDetails[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<'ALL' | PluginInstanceStatus>('ALL');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [installedIds, setInstalledIds] = useState<string[]>(() => readInstalledIds());

    const loadPlugins = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await pluginApi.getAllWithDetails();
            setPlugins(data);
            setSelectedId((prev) =>
                prev && data.some((p) => p.id === prev) ? prev : data[0]?.id ?? null
            );
        } catch (err) {
            setError(
                err instanceof Error && err.message
                    ? err.message
                    : 'Не удалось загрузить список плагинов.'
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        void loadPlugins();
    }, [isOpen, loadPlugins]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    const filteredPlugins = useMemo(() => {
        const q = search.trim().toLowerCase();
        return plugins.filter((plugin) => {
            const matchesQuery =
                !q ||
                plugin.name.toLowerCase().includes(q) ||
                plugin.id.toLowerCase().includes(q) ||
                plugin.description.toLowerCase().includes(q);

            const matchesStatus =
                statusFilter === 'ALL' ||
                plugin.instances.some((inst) => inst.status === statusFilter);

            return matchesQuery && matchesStatus;
        });
    }, [plugins, search, statusFilter]);

    const selectedPlugin = useMemo(
        () => filteredPlugins.find((p) => p.id === selectedId) ?? filteredPlugins[0] ?? null,
        [filteredPlugins, selectedId]
    );

    const toggleInstall = (pluginId: string) => {
        setInstalledIds((prev) => {
            const next = prev.includes(pluginId)
                ? prev.filter((id) => id !== pluginId)
                : [...prev, pluginId];
            writeInstalledIds(next);
            return next;
        });
    };

    const handleDownloadSpec = (plugin: PluginDetails) => {
        const blob = new Blob([JSON.stringify(plugin, null, 2)], {
            type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${plugin.id}-v${plugin.version}.json`;
        link.click();
        URL.revokeObjectURL(url);
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            onClick={onClose}
        >
            <div
                className="flex h-[82vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#2f2f2f] bg-[#161616] text-gray-200 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#2a2a2a] bg-[#1e1e1e] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                        <Puzzle size={18} className="text-blue-400" />
                        <h2 className="text-sm font-semibold tracking-wide">Плагины</h2>
                        <span className="rounded bg-[#2a2a2a] px-2 py-0.5 text-[11px] text-gray-400">
                            {plugins.length}
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void loadPlugins()}
                            disabled={isLoading}
                            className="flex items-center gap-1.5 rounded border border-[#333] bg-[#242424] px-2.5 py-1 text-xs text-gray-300 hover:bg-[#2e2e2e] disabled:opacity-50"
                        >
                            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
                            Обновить
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded p-1 text-gray-400 hover:bg-[#2a2a2a] hover:text-gray-200"
                            aria-label="Закрыть"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-2.5 border-b border-[#262626] bg-[#1a1a1a] px-4 py-2.5">
                    <div className="relative min-w-[220px] flex-1">
                        <Search
                            size={14}
                            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Поиск по названию, ID или описанию..."
                            className="w-full rounded border border-[#303030] bg-[#121212] py-1.5 pl-8 pr-3 text-xs text-gray-200 placeholder-gray-500 outline-none focus:border-blue-500/60"
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) =>
                            setStatusFilter(e.target.value as 'ALL' | PluginInstanceStatus)
                        }
                        className="rounded border border-[#303030] bg-[#121212] px-2.5 py-1.5 text-xs text-gray-200 outline-none focus:border-blue-500/60"
                    >
                        <option value="ALL">Все статусы</option>
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="STARTING">STARTING</option>
                        <option value="UNAVAILABLE">UNAVAILABLE</option>
                        <option value="STOPPED">STOPPED</option>
                    </select>
                </div>

                {/* Body */}
                <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[320px_1fr]">
                    {/* List */}
                    <div className="overflow-y-auto border-b border-[#262626] p-2 md:border-b-0 md:border-r">
                        {isLoading && plugins.length === 0 ? (
                            <p className="px-3 py-6 text-center text-xs text-gray-500">
                                Загрузка плагинов...
                            </p>
                        ) : error ? (
                            <div className="m-2 rounded border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                                {error}
                            </div>
                        ) : filteredPlugins.length === 0 ? (
                            <p className="px-3 py-6 text-center text-xs text-gray-500">
                                Плагины не найдены
                            </p>
                        ) : (
                            <div className="space-y-1">
                                {filteredPlugins.map((plugin) => {
                                    const isSelected = selectedPlugin?.id === plugin.id;
                                    const isInstalled = installedIds.includes(plugin.id);
                                    const hasActive = plugin.instances.some(
                                        (i) => i.status === 'ACTIVE'
                                    );

                                    return (
                                        <button
                                            key={plugin.id}
                                            type="button"
                                            onClick={() => setSelectedId(plugin.id)}
                                            className={`w-full rounded-md border p-2.5 text-left transition-colors ${
                                                isSelected
                                                    ? 'border-blue-500/50 bg-blue-500/10'
                                                    : 'border-transparent bg-[#1c1c1c] hover:border-[#2e2e2e] hover:bg-[#222]'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="truncate text-xs font-medium text-gray-100">
                                                    {plugin.name}
                                                </span>
                                                <span className="shrink-0 rounded bg-[#2a2a2a] px-1.5 py-0.5 text-[10px] text-gray-400">
                                                    v{plugin.version}
                                                </span>
                                            </div>
                                            <p className="mt-1 line-clamp-2 text-[11px] text-gray-400">
                                                {plugin.description || 'Без описания'}
                                            </p>
                                            <div className="mt-2 flex items-center gap-2 text-[10px]">
                                                <span
                                                    className={`inline-flex items-center gap-1 ${
                                                        hasActive ? 'text-emerald-400' : 'text-gray-500'
                                                    }`}
                                                >
                                                    <span
                                                        className={`h-1.5 w-1.5 rounded-full ${
                                                            hasActive ? 'bg-emerald-400' : 'bg-gray-500'
                                                        }`}
                                                    />
                                                    {hasActive ? 'Online' : 'Offline'}
                                                </span>
                                                {isInstalled && (
                                                    <span className="rounded bg-blue-500/15 px-1.5 py-0.5 text-blue-300">
                                                        Установлен
                                                    </span>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Details */}
                    <div className="overflow-y-auto p-5">
                        {!selectedPlugin ? (
                            <div className="flex h-full items-center justify-center text-xs text-gray-500">
                                Выберите плагин слева, чтобы посмотреть детали
                            </div>
                        ) : (
                            <div className="space-y-5">
                                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#262626] pb-4">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-base font-semibold text-white">
                                                {selectedPlugin.name}
                                            </h3>
                                            <span className="rounded bg-[#262626] px-2 py-0.5 text-xs text-gray-300">
                                                v{selectedPlugin.version}
                                            </span>
                                        </div>
                                        <p className="mt-1 font-mono text-[11px] text-gray-500">
                                            ID: {selectedPlugin.id} · manifest {selectedPlugin.manifestVersion}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleDownloadSpec(selectedPlugin)}
                                            className="flex items-center gap-1.5 rounded border border-[#353535] bg-[#222] px-3 py-1.5 text-xs text-gray-200 hover:bg-[#2c2c2c]"
                                        >
                                            <Download size={14} />
                                            Скачать описание
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => toggleInstall(selectedPlugin.id)}
                                            className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${
                                                installedIds.includes(selectedPlugin.id)
                                                    ? 'border border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                                                    : 'bg-blue-600 text-white hover:bg-blue-500'
                                            }`}
                                        >
                                            {installedIds.includes(selectedPlugin.id) ? (
                                                <>
                                                    <Trash2 size={14} />
                                                    Удалить
                                                </>
                                            ) : (
                                                <>
                                                    <Check size={14} />
                                                    Установить
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <h4 className="mb-1.5 text-xs font-medium uppercase tracking-wider text-gray-400">
                                        Описание
                                    </h4>
                                    <p className="text-sm leading-relaxed text-gray-300">
                                        {selectedPlugin.description || 'Описание отсутствует.'}
                                    </p>
                                </div>

                                <div>
                                    <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-400">
                                        Capabilities ({selectedPlugin.capabilities.length})
                                    </h4>
                                    {selectedPlugin.capabilities.length === 0 ? (
                                        <p className="text-xs text-gray-500">Нет зарегистрированных capabilities</p>
                                    ) : (
                                        <div className="space-y-1.5">
                                            {selectedPlugin.capabilities.map((cap) => (
                                                <div
                                                    key={cap.id}
                                                    className="rounded border border-[#282828] bg-[#1c1c1c] px-3 py-2"
                                                >
                                                    <div className="font-mono text-xs text-blue-300">
                                                        {cap.id}
                                                    </div>
                                                    {cap.description && (
                                                        <div className="mt-0.5 text-xs text-gray-400">
                                                            {cap.description}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-400">
                                        Instances ({selectedPlugin.instances.length})
                                    </h4>
                                    {selectedPlugin.instances.length === 0 ? (
                                        <p className="text-xs text-gray-500">Нет активных инстансов</p>
                                    ) : (
                                        <div className="space-y-1.5">
                                            {selectedPlugin.instances.map((inst) => (
                                                <div
                                                    key={inst.id}
                                                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#282828] bg-[#1c1c1c] px-3 py-2 text-xs"
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <Server size={13} className="shrink-0 text-gray-500" />
                                                        <span className="truncate font-mono text-gray-200">
                                                            {inst.endpoint}
                                                        </span>
                                                    </div>
                                                    <span
                                                        className={`rounded border px-2 py-0.5 text-[10px] font-medium ${getStatusBadgeClass(
                                                            inst.status
                                                        )}`}
                                                    >
                                                        {inst.status}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}