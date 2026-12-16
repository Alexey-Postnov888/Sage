package ru.sage.commandservice.data.mapper

import org.jetbrains.exposed.v1.core.ResultRow
import ru.sage.commandservice.data.exposed.table.ExecutionsTable
import ru.sage.commandservice.domain.model.Execution
import ru.sage.commandservice.domain.model.enums.ExecutionStatus

fun ResultRow.toExecution() = Execution(
    id = this[ExecutionsTable.id],
    capabilityId = this[ExecutionsTable.capabilityId],
    payload = this[ExecutionsTable.payload],
    status = ExecutionStatus.valueOf(this[ExecutionsTable.status]),
    result = this[ExecutionsTable.result],
    error = this[ExecutionsTable.error],
    createdAt = this[ExecutionsTable.createdAt],
    acceptedAt = this[ExecutionsTable.acceptedAt],
    completedAt = this[ExecutionsTable.completedAt],
    expiresAt = this[ExecutionsTable.expiresAt]
)