package ru.sage.commandservice.data.client.registry.dto

import java.util.UUID

data class PluginInstanceResponse(
    val id: UUID,
    val pluginId: String,
    val endpoint: String,
    val status: String
)