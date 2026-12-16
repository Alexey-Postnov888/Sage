package ru.sage.commandservice.domain.strategy

import ru.sage.commandservice.domain.model.PluginCommandDispatchAttempt
import ru.sage.commandservice.domain.model.PluginInstance

interface PluginInstanceSelectionStrategy {
    fun select(
        instances: List<PluginInstance>,
        previousAttempts: List<PluginCommandDispatchAttempt>
    ): PluginInstance?
}