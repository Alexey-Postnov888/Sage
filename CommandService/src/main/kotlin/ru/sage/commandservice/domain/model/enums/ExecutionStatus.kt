package ru.sage.commandservice.domain.model.enums

enum class ExecutionStatus {
    PENDING,
    DISPATCHING,
    RUNNING,
    SUCCESS,
    FAILED,
    UNKNOWN
}