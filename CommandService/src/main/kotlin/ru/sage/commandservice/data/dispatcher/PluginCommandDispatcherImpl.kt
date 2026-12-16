package ru.sage.commandservice.data.dispatcher

import org.springframework.stereotype.Component
import ru.sage.commandservice.domain.client.RegistryClient
import ru.sage.commandservice.domain.dispatcher.PluginCommandAttemptDispatcher
import ru.sage.commandservice.domain.dispatcher.PluginCommandDispatcher
import ru.sage.commandservice.domain.model.PluginCommand
import ru.sage.commandservice.domain.model.PluginCommandDispatchAttempt
import ru.sage.commandservice.domain.model.PluginCommandDispatchResult
import ru.sage.commandservice.domain.model.enums.PluginCommandDispatchAttemptStatus
import ru.sage.commandservice.domain.repository.PluginCommandDispatchAttemptRepository
import ru.sage.commandservice.domain.strategy.PluginInstanceSelectionStrategy
import java.time.LocalDateTime
import java.util.UUID

@Component
class PluginCommandDispatcherImpl(
    private val registryClient: RegistryClient,
    private val selectionStrategy: PluginInstanceSelectionStrategy,
    private val attemptDispatcher: PluginCommandAttemptDispatcher,
    private val attemptRepository: PluginCommandDispatchAttemptRepository
) : PluginCommandDispatcher {
    override fun dispatch(
        executionId: UUID,
        command: PluginCommand
    ): PluginCommandDispatchResult {
        val instances = registryClient.findActiveInstancesByCapabilityId(
            command.capabilityId
        )

        val previousAttempts = attemptRepository.findAllByExecutionId(executionId)

        val instance = selectionStrategy.select(
            instances = instances,
            previousAttempts = previousAttempts
        ) ?: return PluginCommandDispatchResult(
            status = PluginCommandDispatchAttemptStatus.FAILED,
            httpStatus = null,
            error = "No eligible plugin instances found"
        )

        val attempt = attemptRepository.save(
            PluginCommandDispatchAttempt(
                id = UUID.randomUUID(),
                executionId = executionId,
                pluginInstanceId = instance.id,
                attemptNumber = (previousAttempts.maxOfOrNull { it.attemptNumber } ?: 0) + 1,
                endpoint = instance.endpoint,
                status = PluginCommandDispatchAttemptStatus.IN_PROGRESS,
                httpStatus = null,
                error = null,
                createdAt = LocalDateTime.now(),
                completedAt = null
            )
        )

        val result = try {
            attemptDispatcher.dispatch(executionId, instance, command)
        } catch (exception: Exception) {
            attemptRepository.update(
                attempt.copy(
                    status = PluginCommandDispatchAttemptStatus.UNKNOWN,
                    error = exception.message ?: exception::class.simpleName,
                    completedAt = LocalDateTime.now()
                )
            )

            throw exception
        }

        attemptRepository.update(
            attempt.copy(
                status = result.status,
                httpStatus = result.httpStatus,
                error = result.error,
                completedAt = LocalDateTime.now()
            )
        )

        return result
    }
}