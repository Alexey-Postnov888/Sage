package ru.sage.commandservice.domain.model

import ru.sage.commandservice.domain.model.enums.ExecutionStatus
import tools.jackson.databind.JsonNode
import java.time.LocalDateTime
import java.util.UUID

data class Execution(
    val id: UUID,
    val capabilityId: String,
    val payload: JsonNode,
    val status: ExecutionStatus,
    val result: JsonNode?,
    val error: String?,
    val createdAt: LocalDateTime,
    val acceptedAt: LocalDateTime?,
    val completedAt: LocalDateTime?,
    val expiresAt: LocalDateTime
)
