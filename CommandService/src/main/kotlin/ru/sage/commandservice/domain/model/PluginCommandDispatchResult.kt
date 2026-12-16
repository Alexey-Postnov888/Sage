package ru.sage.commandservice.domain.model

import ru.sage.commandservice.domain.model.enums.PluginCommandDispatchAttemptStatus

data class PluginCommandDispatchResult(
    val status: PluginCommandDispatchAttemptStatus,
    val httpStatus: Int?,
    val error: String?
)