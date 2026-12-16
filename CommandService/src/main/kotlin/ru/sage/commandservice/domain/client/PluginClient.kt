package ru.sage.commandservice.domain.client

import ru.sage.commandservice.domain.model.PluginCommand
import ru.sage.commandservice.domain.model.PluginInstance

interface PluginClient {
    fun sendCommand(
        instance: PluginInstance,
        command: PluginCommand
    ): Int
}