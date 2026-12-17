package ru.sage.ocrservice.presentation.model

import tools.jackson.databind.JsonNode
import java.util.UUID

data class CommandRequest(
    val executionId: UUID,
    val capabilityId: String,
    val payload: JsonNode
)
