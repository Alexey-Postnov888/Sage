package ru.sage.commandservice.data.exposed.table

import org.jetbrains.exposed.v1.core.Table
import org.jetbrains.exposed.v1.core.java.javaUUID
import org.jetbrains.exposed.v1.javatime.datetime
import ru.sage.commandservice.data.exposed.ulils.jacksonJsonb

object ExecutionsTable : Table("executions") {
    val id = javaUUID("id")

    val capabilityId = varchar("capability_id", 255)

    val payload = jacksonJsonb("payload")

    val status = varchar("status", 32)

    val result = jacksonJsonb("result").nullable()

    val error = text("error").nullable()

    val createdAt = datetime("created_at")

    val acceptedAt = datetime("accepted_at").nullable()

    val completedAt = datetime("completed_at").nullable()

    val expiresAt = datetime("expires_at")

    override val primaryKey = PrimaryKey(id)
}