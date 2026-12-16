package ru.sage.commandservice.data.exposed.repository

import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import org.springframework.stereotype.Repository
import ru.sage.commandservice.data.mapper.toExecution
import ru.sage.commandservice.data.exposed.table.ExecutionsTable
import ru.sage.commandservice.domain.model.Execution
import ru.sage.commandservice.domain.repository.ExecutionRepository
import java.util.*

@Repository
class ExecutionRepositoryImpl : ExecutionRepository {
    override fun save(execution: Execution): Execution = transaction {
        ExecutionsTable.insert {
            it[id] = execution.id
            it[capabilityId] = execution.capabilityId
            it[payload] = execution.payload
            it[status] = execution.status.name
            it[result] = execution.result
            it[error] = execution.error
            it[createdAt] = execution.createdAt
            it[acceptedAt] = execution.acceptedAt
            it[completedAt] = execution.completedAt
            it[expiresAt] = execution.expiresAt
        }

        execution
    }

    override fun findById(id: UUID): Execution? = transaction {
        ExecutionsTable
            .selectAll()
            .where { ExecutionsTable.id eq id }
            .singleOrNull()
            ?.toExecution()
    }

    override fun update(execution: Execution): Execution = transaction {
        val updatedRows = ExecutionsTable.update(
            where = { ExecutionsTable.id eq execution.id }
        ) {
            it[capabilityId] = execution.capabilityId
            it[payload] = execution.payload
            it[status] = execution.status.name
            it[result] = execution.result
            it[error] = execution.error
            it[createdAt] = execution.createdAt
            it[acceptedAt] = execution.acceptedAt
            it[completedAt] = execution.completedAt
            it[expiresAt] = execution.expiresAt
        }

        check(updatedRows == 1) {
            "Execution with id ${execution.id} was not found"
        }

        execution
    }
}