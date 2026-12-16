package ru.sage.commandservice.domain.model

import tools.jackson.databind.JsonNode

data class PluginCommand(
    val capabilityId: String,
    val payload: JsonNode
)