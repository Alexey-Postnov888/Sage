package ru.sage.contentservice.presentation.controller;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import ru.sage.contentservice.domain.usecase.CommandUseCase;
import ru.sage.contentservice.domain.usecase.WorkspaceUseCase;
import ru.sage.contentservice.presentation.model.CommandRequest;

@RestController
@RequestMapping("/api/v1/commands")
public class CommandController {

    private final CommandUseCase commandUseCase;

    public CommandController(CommandUseCase commandUseCase) {
        this.commandUseCase = commandUseCase;
    }

    @PostMapping("/")
    @ResponseStatus(HttpStatus.CREATED)
    public void commandResolve(@RequestBody CommandRequest request) {
        switch (request.capabilityId()) {
            case "create.workspace":
                commandUseCase.createWorkspace(
                        request.executionId(),
                        request.payload().get("title").asString(),
                        request.payload().get("userId").asString());
                break;
            default:
                throw new IllegalArgumentException("Invalid command: " + request.capabilityId());
        }
    }
}
