package ru.sage.commandservice.domain.model.enums

import tools.jackson.databind.JsonNode

data class ExecutionCallback(
    val status: ExecutionCallbackStatus,
    val result: JsonNode?,
    val error: String?
)
