package ru.sage.commandservice.data.mapper

import org.jetbrains.exposed.v1.core.ResultRow
import ru.sage.commandservice.data.exposed.table.DispatchAttemptsTable
import ru.sage.commandservice.domain.model.PluginCommandDispatchAttempt
import ru.sage.commandservice.domain.model.enums.PluginCommandDispatchAttemptStatus

fun ResultRow.toDispatchAttempt() = PluginCommandDispatchAttempt(
    id = this[DispatchAttemptsTable.id],
    executionId = this[DispatchAttemptsTable.executionId],
    pluginInstanceId = this[DispatchAttemptsTable.pluginInstanceId],
    attemptNumber = this[DispatchAttemptsTable.attemptNumber],
    endpoint = this[DispatchAttemptsTable.endpoint],
    status = PluginCommandDispatchAttemptStatus.valueOf(this[DispatchAttemptsTable.status]),
    httpStatus = this[DispatchAttemptsTable.httpStatus],
    error = this[DispatchAttemptsTable.error],
    createdAt = this[DispatchAttemptsTable.createdAt],
    completedAt = this[DispatchAttemptsTable.completedAt]
)