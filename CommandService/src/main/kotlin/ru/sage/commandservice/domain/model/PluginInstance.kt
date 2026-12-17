package ru.sage.commandservice.domain.model

import ru.sage.commandservice.domain.model.enums.PluginInstanceStatus
import java.util.UUID

data class PluginInstance(
    val id: UUID,
    val pluginId: String,
    val endpoint: String,
    val status: PluginInstanceStatus
)