package ru.sage.commandservice.data.exposed.table

import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.core.Table
import org.jetbrains.exposed.v1.core.java.javaUUID
import org.jetbrains.exposed.v1.javatime.datetime

object DispatchAttemptsTable : Table("dispatch_attempts") {
    val id = javaUUID("id")

    val executionId = reference(
        name = "execution_id",
        refColumn = ExecutionsTable.id,
        onDelete = ReferenceOption.CASCADE
    )

    val pluginInstanceId = javaUUID("plugin_instance_id")

    val attemptNumber = integer("attempt_number")

    val endpoint = text("endpoint")

    val status = varchar("status", 32)

    val httpStatus = integer("http_status").nullable()

    val error = text("error").nullable()

    val createdAt = datetime("created_at")

    val completedAt = datetime("completed_at").nullable()

    override val primaryKey = PrimaryKey(id)

    init {
        uniqueIndex(
            customIndexName = "uq_idx_dispatch_attempts_execution_attempt",
            executionId,
            attemptNumber)
    }
}