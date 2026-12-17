package ru.sage.commandservice.domain.usecase

import org.springframework.stereotype.Service
import ru.sage.commandservice.data.config.CommandServiceProperties
import ru.sage.commandservice.domain.dispatcher.PluginCommandDispatcher
import ru.sage.commandservice.domain.model.Execution
import ru.sage.commandservice.domain.model.PluginCommand
import ru.sage.commandservice.domain.model.enums.ExecutionStatus
import ru.sage.commandservice.domain.model.enums.PluginCommandDispatchAttemptStatus
import ru.sage.commandservice.domain.repository.ExecutionRepository
import java.time.LocalDateTime
import java.util.UUID

interface CreateExecutionUseCase {
    operator fun invoke(command: PluginCommand): Execution
}

@Service
class CreateExecutionUseCaseImpl(
    private val executionRepository: ExecutionRepository,
    private val pluginCommandDispatcher: PluginCommandDispatcher,
    private val properties: CommandServiceProperties
) : CreateExecutionUseCase {
    override fun invoke(command: PluginCommand): Execution {
        val now = LocalDateTime.now()

        val execution = executionRepository.save(
            Execution(
                id = UUID.randomUUID(),
                capabilityId = command.capabilityId,
                payload = command.payload,
                status = ExecutionStatus.PENDING,
                result = null,
                error = null,
                createdAt = now,
                acceptedAt = null,
                completedAt = null,
                expiresAt = now.plus(properties.execution.ttl)
            )
        )

        val dispatchingExecution = executionRepository.update(
            execution.copy(
                status = ExecutionStatus.DISPATCHING
            )
        )

        val dispatchResult = pluginCommandDispatcher.dispatch(
            executionId = dispatchingExecution.id,
            command = command
        )

        val completedAt = LocalDateTime.now()

        val updatedExecution = when (dispatchResult.status) {
            PluginCommandDispatchAttemptStatus.ACCEPTED ->
                dispatchingExecution.copy(
                    status = ExecutionStatus.RUNNING,
                    acceptedAt = completedAt
                )

            PluginCommandDispatchAttemptStatus.REJECTED,
            PluginCommandDispatchAttemptStatus.FAILED ->
                dispatchingExecution.copy(
                    status = ExecutionStatus.FAILED,
                    error = dispatchResult.error,
                    completedAt = completedAt
                )

            PluginCommandDispatchAttemptStatus.UNKNOWN ->
                dispatchingExecution.copy(
                    status = ExecutionStatus.UNKNOWN,
                    error = dispatchResult.error
                )

            PluginCommandDispatchAttemptStatus.IN_PROGRESS ->
                error("Unexpected dispatch result: IN_PROGRESS")
        }

        return executionRepository.update(updatedExecution)
    }
}