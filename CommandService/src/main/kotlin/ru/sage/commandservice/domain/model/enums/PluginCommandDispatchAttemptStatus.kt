package ru.sage.commandservice.domain.model.enums

enum class PluginCommandDispatchAttemptStatus {
    IN_PROGRESS,
    ACCEPTED,
    REJECTED,
    FAILED,
    UNKNOWN
}