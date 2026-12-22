package ru.sage.graphservice.controller;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.task.TaskExecutor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import ru.sage.graphservice.dto.CommandRequest;
import ru.sage.graphservice.service.GraphCommandService;

@RestController
@RequestMapping("/api/v1/commands")
public class CommandController {

    private final GraphCommandService graphCommandService;
    private final TaskExecutor commandExecutor;

    public CommandController(
            GraphCommandService graphCommandService,
            @Qualifier("commandExecutor") TaskExecutor commandExecutor
    ) {
        this.graphCommandService = graphCommandService;
        this.commandExecutor = commandExecutor;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void commandResolve(@RequestBody CommandRequest request) {
        switch (request.capabilityId()) {
            case "graph.links.get" -> commandExecutor.execute(() ->
                    graphCommandService.getProjectLinks(request.executionId(), request.payload())
            );
            case "graph.links.set" -> commandExecutor.execute(() ->
                    graphCommandService.setNoteLinks(request.executionId(), request.payload())
            );
            case "graph.link.create" -> commandExecutor.execute(() ->
                    graphCommandService.createLink(request.executionId(), request.payload())
            );
            case "graph.link.delete" -> commandExecutor.execute(() ->
                    graphCommandService.deleteLink(request.executionId(), request.payload())
            );
            case "graph.note.cleanup" -> commandExecutor.execute(() ->
                    graphCommandService.cleanupNoteLinks(request.executionId(), request.payload())
            );
            default -> throw new IllegalArgumentException("Unknown capabilityId: " + request.capabilityId());
        }
    }
}