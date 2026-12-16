package ru.sage.commandservice.data.dispatcher

import org.springframework.stereotype.Component
import org.springframework.web.client.ResourceAccessException
import org.springframework.web.client.RestClientResponseException
import ru.sage.commandservice.domain.client.PluginClient
import ru.sage.commandservice.domain.dispatcher.PluginCommandAttemptDispatcher
import ru.sage.commandservice.domain.model.PluginCommand
import ru.sage.commandservice.domain.model.PluginCommandDispatchResult
import ru.sage.commandservice.domain.model.PluginInstance
import ru.sage.commandservice.domain.model.enums.PluginCommandDispatchAttemptStatus
import java.util.UUID

@Component
class PluginCommandAttemptDispatcherImpl(
    private val pluginClient: PluginClient
) : PluginCommandAttemptDispatcher {
    override fun dispatch(
        executionId: UUID,
        instance: PluginInstance,
        command: PluginCommand
    ): PluginCommandDispatchResult =
        try {
            val httpStatus = pluginClient.sendCommand(executionId, instance, command)

            if (httpStatus == 202) {
                PluginCommandDispatchResult(
                    status = PluginCommandDispatchAttemptStatus.ACCEPTED,
                    httpStatus = httpStatus,
                    error = null
                )
            } else {
                PluginCommandDispatchResult(
                    status = PluginCommandDispatchAttemptStatus.REJECTED,
                    httpStatus = httpStatus,
                    error = "Expected HTTP 202 Accepted, received $httpStatus"
                )
            }
        } catch (exception: RestClientResponseException) {
            val httpStatus = exception.statusCode.value()

            PluginCommandDispatchResult(
                status = if (exception.statusCode.is4xxClientError) {
                    PluginCommandDispatchAttemptStatus.REJECTED
                } else {
                    PluginCommandDispatchAttemptStatus.UNKNOWN
                },
                httpStatus = httpStatus,
                error = exception.message
            )
        } catch (exception: ResourceAccessException) {
            PluginCommandDispatchResult(
                status = PluginCommandDispatchAttemptStatus.UNKNOWN,
                httpStatus = null,
                error = exception.message
            )
        }
}