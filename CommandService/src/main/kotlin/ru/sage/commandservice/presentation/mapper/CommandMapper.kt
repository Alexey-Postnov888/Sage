package ru.sage.commandservice.presentation.mapper

import ru.sage.commandservice.domain.model.Execution
import ru.sage.commandservice.presentation.dto.CommandResponse

fun Execution.toCommandResponse() = CommandResponse(
    executionId = id,
    status = status
)