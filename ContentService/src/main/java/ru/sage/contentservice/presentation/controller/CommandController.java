package ru.sage.contentservice.presentation.controller;

import org.springframework.core.task.TaskExecutor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import ru.sage.contentservice.domain.usecase.CommandUseCase;
import ru.sage.contentservice.presentation.model.CommandRequest;

@RestController
@RequestMapping("/api/v1/commands")
public class CommandController {

    private final CommandUseCase commandUseCase;
    private final TaskExecutor commandExecutor;

    public CommandController(CommandUseCase commandUseCase, TaskExecutor commandExecutor) {
        this.commandUseCase = commandUseCase;
        this.commandExecutor = commandExecutor;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void commandResolve(@RequestBody CommandRequest request) {
        switch (request.capabilityId()) {
            case "create.workspace":
                commandExecutor.execute(() ->
                        commandUseCase.createWorkspace(
                                request.executionId(),
                                request.payload().get("title").asString(),
                                request.payload().get("userId").asString()
                        )
                );
                break;

            default:
                throw new IllegalArgumentException("Invalid command: " + request.capabilityId());
        }
    }
}
