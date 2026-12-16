package ru.sage.commandservice.data.client.plugin.dto

import tools.jackson.databind.JsonNode

data class PluginCommandRequest(
    val capabilityId: String,
    val payload: JsonNode
)
