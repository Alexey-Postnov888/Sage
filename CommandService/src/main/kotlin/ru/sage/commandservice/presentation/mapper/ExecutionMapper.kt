package ru.sage.commandservice.presentation.mapper

import ru.sage.commandservice.domain.model.Execution
import ru.sage.commandservice.presentation.dto.ExecutionResponse

fun Execution.toExecutionResponse(): ExecutionResponse = ExecutionResponse(
    id = id,
    capabilityId = capabilityId,
    status = status,
    result = result,
    error = error,
    createdAt = createdAt,
    acceptedAt = acceptedAt,
    completedAt = completedAt
)