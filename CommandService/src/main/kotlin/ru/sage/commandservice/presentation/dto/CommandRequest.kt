package ru.sage.commandservice.presentation.dto

import jakarta.validation.constraints.NotBlank
import tools.jackson.databind.JsonNode

data class CommandRequest(
    @field:NotBlank
    val capabilityId: String,
    val payload: JsonNode
)
