package ru.sage.commandservice.data.client.plugin.dto

import tools.jackson.databind.JsonNode
import java.util.UUID

data class PluginCommandRequest(
    val executionId: UUID,
    val capabilityId: String,
    val payload: JsonNode
)
