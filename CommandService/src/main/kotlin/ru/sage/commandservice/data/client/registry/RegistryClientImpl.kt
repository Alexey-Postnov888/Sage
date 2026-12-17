package ru.sage.commandservice.data.client.registry

import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.stereotype.Component
import org.springframework.web.client.RestClient
import org.springframework.web.client.body
import ru.sage.commandservice.data.client.registry.dto.PluginInstanceResponse
import ru.sage.commandservice.data.mapper.toPluginInstance
import ru.sage.commandservice.domain.client.RegistryClient
import ru.sage.commandservice.domain.model.PluginInstance

@Component
class RegistryClientImpl(
    @Qualifier("registryRestClient")
    private val restClient: RestClient
) : RegistryClient {
    override fun findActiveInstancesByCapabilityId(capabilityId: String): List<PluginInstance> =
        restClient.get()
            .uri("/api/v1/capabilities/{capabilityId}/instances?status=ACTIVE", capabilityId)
            .retrieve()
            .body<List<PluginInstanceResponse>>()
            .orEmpty()
            .map { it.toPluginInstance() }
}