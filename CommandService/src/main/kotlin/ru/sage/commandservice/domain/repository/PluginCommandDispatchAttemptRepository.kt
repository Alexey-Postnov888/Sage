package ru.sage.commandservice.domain.repository

import ru.sage.commandservice.domain.model.PluginCommandDispatchAttempt
import java.util.UUID

interface PluginCommandDispatchAttemptRepository {
    fun save(attempt: PluginCommandDispatchAttempt): PluginCommandDispatchAttempt
    fun findById(id: UUID): PluginCommandDispatchAttempt?
    fun findAllByExecutionId(executionId: UUID): List<PluginCommandDispatchAttempt>
    fun update(attempt: PluginCommandDispatchAttempt): PluginCommandDispatchAttempt
}