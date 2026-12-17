package ru.sage.commandservice.presentation.controller

import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.*
import ru.sage.commandservice.domain.usecase.GetExecutionUseCase
import ru.sage.commandservice.domain.usecase.HandleExecutionCallbackUseCase
import ru.sage.commandservice.presentation.dto.ExecutionCallbackRequest
import ru.sage.commandservice.presentation.dto.ExecutionResponse
import ru.sage.commandservice.presentation.mapper.toExecutionCallback
import ru.sage.commandservice.presentation.mapper.toExecutionResponse
import java.util.*

@RestController
@RequestMapping("/api/v1/executions")
class ExecutionController(
    private val handleExecutionCallbackUseCase: HandleExecutionCallbackUseCase,
    private val getExecutionUseCase: GetExecutionUseCase
) {
    @GetMapping("/{executionId}")
    fun getExecution(
        @PathVariable executionId: UUID
    ): ExecutionResponse = getExecutionUseCase(executionId).toExecutionResponse()

    @PostMapping("/{executionId}/callback")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun callback(
        @PathVariable executionId: UUID,
        @RequestBody executionCallback: ExecutionCallbackRequest
    ) {
        handleExecutionCallbackUseCase(
            executionId = executionId,
            callback = executionCallback.toExecutionCallback()
        )
    }
}