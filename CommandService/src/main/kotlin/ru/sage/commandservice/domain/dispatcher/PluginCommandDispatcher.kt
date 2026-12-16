package ru.sage.commandservice.domain.dispatcher

import ru.sage.commandservice.domain.model.PluginCommand
import ru.sage.commandservice.domain.model.PluginCommandDispatchResult
import java.util.UUID

interface PluginCommandDispatcher {
    fun dispatch(
        executionId: UUID,
        command: PluginCommand
    ): PluginCommandDispatchResult
}