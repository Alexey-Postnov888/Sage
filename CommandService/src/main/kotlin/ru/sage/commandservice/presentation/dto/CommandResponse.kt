package ru.sage.commandservice.presentation.dto

import ru.sage.commandservice.domain.model.enums.ExecutionStatus
import java.util.UUID

data class CommandResponse(
    val executionId: UUID,
    val status: ExecutionStatus
)
