package ru.sage.commandservice.domain.dispatcher

import ru.sage.commandservice.domain.model.PluginCommand
import ru.sage.commandservice.domain.model.PluginCommandDispatchResult
import ru.sage.commandservice.domain.model.PluginInstance

interface PluginCommandAttemptDispatcher {
    fun dispatch(
        instance: PluginInstance,
        command: PluginCommand
    ): PluginCommandDispatchResult
}