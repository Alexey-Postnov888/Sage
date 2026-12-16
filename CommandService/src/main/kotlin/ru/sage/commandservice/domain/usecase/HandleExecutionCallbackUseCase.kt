package ru.sage.commandservice.domain.usecase

import org.springframework.stereotype.Service
import ru.sage.commandservice.domain.model.Execution
import ru.sage.commandservice.domain.model.enums.ExecutionCallback
import ru.sage.commandservice.domain.model.enums.ExecutionCallbackStatus
import ru.sage.commandservice.domain.model.enums.ExecutionStatus
import ru.sage.commandservice.domain.repository.ExecutionRepository
import java.time.LocalDateTime
import java.util.UUID

interface HandleExecutionCallbackUseCase {
    operator fun invoke(
        executionId: UUID,
        callback: ExecutionCallback
    ): Execution
}

@Service
class HandleExecutionCallbackUseCaseImpl(
    private val executionRepository: ExecutionRepository
) : HandleExecutionCallbackUseCase {
    override fun invoke(
        executionId: UUID,
        callback: ExecutionCallback
    ): Execution {
        val execution = executionRepository.findById(executionId) ?: throw NoSuchElementException("No execution with id $executionId")

        return when (execution.status) {
            ExecutionStatus.SUCCESS, ExecutionStatus.FAILED -> execution
            ExecutionStatus.RUNNING, ExecutionStatus.UNKNOWN -> {
                val completedAt = LocalDateTime.now()

                val updateExecution = when (callback.status) {
                    ExecutionCallbackStatus.SUCCESS -> execution.copy(
                        status = ExecutionStatus.SUCCESS,
                        result = callback.result,
                        error = null,
                        completedAt = completedAt
                    )

                    ExecutionCallbackStatus.FAILED -> execution.copy(
                        status = ExecutionStatus.FAILED,
                        result = null,
                        error = callback.error,
                        completedAt = completedAt
                    )
                }

                executionRepository.update(updateExecution)
            }

            ExecutionStatus.PENDING, ExecutionStatus.DISPATCHING -> throw IllegalStateException(
                "Cannot handle callback for execution with status ${execution.status}"
            )
        }
    }
}