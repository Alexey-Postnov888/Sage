package ru.sage.commandservice.presentation.controller

import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import ru.sage.commandservice.domain.model.PluginCommand
import ru.sage.commandservice.domain.usecase.CreateExecutionUseCase
import ru.sage.commandservice.presentation.dto.CommandRequest
import ru.sage.commandservice.presentation.dto.CommandResponse
import ru.sage.commandservice.presentation.mapper.toCommandResponse

@RestController
@RequestMapping("/api/v1/commands")
class CommandController(
    private val createExecutionUseCase: CreateExecutionUseCase
) {
    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    fun createCommand(
        @Valid @RequestBody command: CommandRequest
    ): CommandResponse =
        createExecutionUseCase(
            PluginCommand(
                capabilityId = command.capabilityId,
                payload = command.payload
            )
        ).toCommandResponse()
}