package ru.sage.commandservice.domain.client

import ru.sage.commandservice.domain.model.PluginCommand
import ru.sage.commandservice.domain.model.PluginInstance
import java.util.UUID

interface PluginClient {
    fun sendCommand(
        executionId: UUID,
        instance: PluginInstance,
        command: PluginCommand
    ): Int
}