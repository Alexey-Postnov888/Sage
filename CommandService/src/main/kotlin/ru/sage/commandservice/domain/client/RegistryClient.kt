package ru.sage.commandservice.domain.client

import ru.sage.commandservice.domain.model.PluginInstance

interface RegistryClient {
    fun findActiveInstancesByCapabilityId(capabilityId: String): List<PluginInstance>
}