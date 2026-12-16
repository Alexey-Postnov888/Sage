package ru.sage.commandservice.presentation.mapper

import ru.sage.commandservice.domain.model.enums.ExecutionCallback
import ru.sage.commandservice.presentation.dto.ExecutionCallbackRequest

fun ExecutionCallbackRequest.toExecutionCallback() = ExecutionCallback(
    status = status,
    result = result,
    error = error
)