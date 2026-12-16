package ru.sage.commandservice.data.strategy

import org.springframework.stereotype.Component
import ru.sage.commandservice.domain.model.PluginCommandDispatchAttempt
import ru.sage.commandservice.domain.model.PluginInstance
import ru.sage.commandservice.domain.strategy.PluginInstanceSelectionStrategy

@Component
class FirstEligiblePluginInstanceStrategy : PluginInstanceSelectionStrategy {
    override fun select(
        instances: List<PluginInstance>,
        previousAttempts: List<PluginCommandDispatchAttempt>
    ): PluginInstance? {
        val attemptedInstanceIds = previousAttempts
            .mapTo(mutableSetOf()) { it.pluginInstanceId }

        return instances.firstOrNull {
            it.id !in attemptedInstanceIds
        }
    }
}