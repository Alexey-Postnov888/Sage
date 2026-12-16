package ru.sage.commandservice.domain.model

import ru.sage.commandservice.domain.model.enums.PluginCommandDispatchAttemptStatus
import java.time.LocalDateTime
import java.util.UUID

data class PluginCommandDispatchAttempt(
    val id: UUID,
    val executionId: UUID,
    val pluginInstanceId: UUID,
    val attemptNumber: Int,
    val endpoint: String,
    val status: PluginCommandDispatchAttemptStatus,
    val httpStatus: Int?,
    val error: String?,
    val createdAt: LocalDateTime,
    val completedAt: LocalDateTime?
)
