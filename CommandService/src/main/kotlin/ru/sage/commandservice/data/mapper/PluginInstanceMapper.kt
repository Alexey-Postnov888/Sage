package ru.sage.commandservice.data.mapper

import ru.sage.commandservice.data.client.registry.dto.PluginInstanceResponse
import ru.sage.commandservice.domain.model.PluginInstance
import ru.sage.commandservice.domain.model.enums.PluginInstanceStatus

fun PluginInstanceResponse.toPluginInstance() = PluginInstance(
    id = id,
    pluginId = pluginId,
    endpoint = endpoint,
    status = PluginInstanceStatus.valueOf(status)
)