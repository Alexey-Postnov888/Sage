package ru.sage.commandservice.presentation.dto

import ru.sage.commandservice.domain.model.enums.ExecutionCallbackStatus
import tools.jackson.databind.JsonNode

data class ExecutionCallbackRequest(
    val status: ExecutionCallbackStatus,
    val result: JsonNode?,
    val error: String?
)
