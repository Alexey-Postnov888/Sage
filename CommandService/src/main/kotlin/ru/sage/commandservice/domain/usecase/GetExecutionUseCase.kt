package ru.sage.commandservice.domain.usecase

import org.springframework.stereotype.Service
import ru.sage.commandservice.domain.model.Execution
import ru.sage.commandservice.domain.repository.ExecutionRepository
import java.util.UUID

interface GetExecutionUseCase {
    operator fun invoke(executionId: UUID): Execution
}

@Service
class GetExecutionUseCaseImpl(
    private val executionRepository: ExecutionRepository
) : GetExecutionUseCase {
    override fun invoke(executionId: UUID): Execution =
        executionRepository.findById(executionId)
            ?: throw NoSuchElementException("Execution with id $executionId not found")
}