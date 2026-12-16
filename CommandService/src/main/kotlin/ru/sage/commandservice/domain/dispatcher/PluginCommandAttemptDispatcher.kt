package ru.sage.commandservice.domain.dispatcher

import ru.sage.commandservice.domain.model.PluginCommand
import ru.sage.commandservice.domain.model.PluginCommandDispatchResult
import ru.sage.commandservice.domain.model.PluginInstance
import java.util.UUID

interface PluginCommandAttemptDispatcher {
    fun dispatch(
        executionId: UUID,
        instance: PluginInstance,
        command: PluginCommand
    ): PluginCommandDispatchResult
}