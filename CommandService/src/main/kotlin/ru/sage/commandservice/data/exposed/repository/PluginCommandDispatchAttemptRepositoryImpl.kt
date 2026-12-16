package ru.sage.commandservice.data.exposed.repository

import org.jetbrains.exposed.v1.core.SortOrder
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import org.springframework.stereotype.Repository
import ru.sage.commandservice.data.mapper.toDispatchAttempt
import ru.sage.commandservice.data.exposed.table.DispatchAttemptsTable
import ru.sage.commandservice.domain.model.PluginCommandDispatchAttempt
import ru.sage.commandservice.domain.repository.PluginCommandDispatchAttemptRepository
import java.util.UUID

@Repository
class PluginCommandDispatchAttemptRepositoryImpl : PluginCommandDispatchAttemptRepository {
    override fun save(attempt: PluginCommandDispatchAttempt): PluginCommandDispatchAttempt = transaction {
        DispatchAttemptsTable.insert {
            it[id] = attempt.id
            it[executionId] = attempt.executionId
            it[pluginInstanceId] = attempt.pluginInstanceId
            it[attemptNumber] = attempt.attemptNumber
            it[endpoint] = attempt.endpoint
            it[status] = attempt.status.name
            it[httpStatus] = attempt.httpStatus
            it[error] = attempt.error
            it[createdAt] = attempt.createdAt
            it[completedAt] = attempt.completedAt
        }

        attempt
    }

    override fun findById(id: UUID): PluginCommandDispatchAttempt? = transaction {
        DispatchAttemptsTable
            .selectAll()
            .where { DispatchAttemptsTable.id eq id }
            .singleOrNull()
            ?.toDispatchAttempt()
    }

    override fun findAllByExecutionId(executionId: UUID): List<PluginCommandDispatchAttempt> =
        transaction {
            DispatchAttemptsTable
                .selectAll()
                .where { DispatchAttemptsTable.executionId eq executionId }
                .orderBy(DispatchAttemptsTable.attemptNumber to SortOrder.ASC)
                .map { it.toDispatchAttempt() }
        }

    override fun update(attempt: PluginCommandDispatchAttempt): PluginCommandDispatchAttempt = transaction {
        val updatedRows = DispatchAttemptsTable.update(
            where = { DispatchAttemptsTable.id eq attempt.id }
        ) {
            it[status] = attempt.status.name
            it[httpStatus] = attempt.httpStatus
            it[error] = attempt.error
            it[completedAt] = attempt.completedAt
        }

        check(updatedRows == 1) {
            "Dispatch attempt with id ${attempt.id} was not found"
        }

        attempt
    }
}