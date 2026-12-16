package ru.sage.commandservice.domain.repository

import ru.sage.commandservice.domain.model.Execution
import java.util.UUID

interface ExecutionRepository {
    fun save(execution: Execution): Execution
    fun findById(id: UUID): Execution?
    fun update(execution: Execution): Execution
}