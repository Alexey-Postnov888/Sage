import { request } from '../request';

export type PluginInstanceStatus = 'STARTING' | 'ACTIVE' | 'UNAVAILABLE' | 'STOPPED';

export interface PluginResponse {
    id: string;
    name: string;
    description: string;
    version: string;
    manifestVersion: string;
}

export interface PluginCapabilityResponse {
    id: string;
    pluginId: string;
    description: string;
}

export interface PluginInstanceResponse {
    id: string;
    pluginId: string;
    endpoint: string;
    status: PluginInstanceStatus;
}

export interface PluginDetails extends PluginResponse {
    capabilities: PluginCapabilityResponse[];
    instances: PluginInstanceResponse[];
}

const PLUGINS_BASE_URL = '/api/v1/plugins';

export const pluginApi = {
    getAll: (): Promise<PluginResponse[]> =>
        request<PluginResponse[]>(PLUGINS_BASE_URL, { method: 'GET' }),

    getById: (pluginId: string): Promise<PluginResponse> =>
        request<PluginResponse>(`${PLUGINS_BASE_URL}/${encodeURIComponent(pluginId)}`, {
            method: 'GET',
        }),

    getCapabilities: (pluginId: string): Promise<PluginCapabilityResponse[]> =>
        request<PluginCapabilityResponse[]>(
            `${PLUGINS_BASE_URL}/${encodeURIComponent(pluginId)}/capabilities`,
            { method: 'GET' }
        ),

    getInstances: (
        pluginId: string,
        status?: PluginInstanceStatus
    ): Promise<PluginInstanceResponse[]> => {
        const query = status ? `?status=${encodeURIComponent(status)}` : '';
        return request<PluginInstanceResponse[]>(
            `${PLUGINS_BASE_URL}/${encodeURIComponent(pluginId)}/instances${query}`,
            { method: 'GET' }
        );
    },

    async getAllWithDetails(): Promise<PluginDetails[]> {
        const plugins = await this.getAll();
        return Promise.all(
            plugins.map(async (plugin) => {
                const [capRes, instRes] = await Promise.allSettled([
                    this.getCapabilities(plugin.id),
                    this.getInstances(plugin.id),
                ]);

                return {
                    ...plugin,
                    capabilities: capRes.status === 'fulfilled' ? capRes.value : [],
                    instances: instRes.status === 'fulfilled' ? instRes.value : [],
                };
            })
        );
    },
};