package ru.sage.commandservice.data.client.plugin

import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.stereotype.Component
import org.springframework.web.client.RestClient
import ru.sage.commandservice.data.client.plugin.dto.PluginCommandRequest
import ru.sage.commandservice.domain.client.PluginClient
import ru.sage.commandservice.domain.model.PluginCommand
import ru.sage.commandservice.domain.model.PluginInstance

@Component
class PluginClientImpl(
    @Qualifier("pluginRestClient")
    private val restClient: RestClient
) : PluginClient {
    override fun sendCommand(
        instance: PluginInstance,
        command: PluginCommand
    ): Int =
        restClient.post()
            .uri(instance.endpoint)
            .body(
                PluginCommandRequest(
                    capabilityId = command.capabilityId,
                    payload = command.payload
                )
            )
            .retrieve()
            .toBodilessEntity()
            .statusCode
            .value()
}