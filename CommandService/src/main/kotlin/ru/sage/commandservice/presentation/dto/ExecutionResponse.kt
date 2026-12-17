package ru.sage.commandservice.presentation.dto

import ru.sage.commandservice.domain.model.enums.ExecutionStatus
import tools.jackson.databind.JsonNode
import java.time.LocalDateTime
import java.util.UUID

data class ExecutionResponse(
    val id: UUID,
    val capabilityId: String,
    val status: ExecutionStatus,
    val result: JsonNode?,
    val error: String?,
    val createdAt: LocalDateTime,
    val acceptedAt: LocalDateTime?,
    val completedAt: LocalDateTime?,
)
