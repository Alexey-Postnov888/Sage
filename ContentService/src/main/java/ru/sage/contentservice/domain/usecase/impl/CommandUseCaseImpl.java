package ru.sage.contentservice.domain.usecase.impl;

import org.springframework.stereotype.Service;
import ru.sage.contentservice.data.clent.CommandClient;
import ru.sage.contentservice.domain.model.WorkspaceDomain;
import ru.sage.contentservice.domain.usecase.CommandUseCase;
import ru.sage.contentservice.domain.usecase.WorkspaceUseCase;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class CommandUseCaseImpl implements CommandUseCase {

    private final CommandClient commandClient;
    private final ObjectMapper mapper;
    private final WorkspaceUseCase workspaceUseCase;

    public CommandUseCaseImpl(CommandClient commandClient, ObjectMapper mapper, WorkspaceUseCase workspaceUseCase) {
        this.commandClient = commandClient;
        this.mapper = mapper;
        this.workspaceUseCase = workspaceUseCase;
    }


    @Override
    public WorkspaceDomain createWorkspace(UUID executionId, String title, String userId) {
        var workspace = workspaceUseCase.createWorkspace(title, userId);

        if (workspace != null) {
            commandClient.sendCommandCallback(
                    executionId,
                    "SUCCESS",
                    Optional.of(mapper.valueToTree(workspace)),
                    Optional.of(""));
        } else {
            commandClient.sendCommandCallback(
                    executionId,
                    "FAILED",
                    Optional.empty(),
                    Optional.of("WORKSPACE IS NULLLLLL"));
        }

        return workspace;
    }

    @Override
    public List<WorkspaceDomain> getAllWorkspaces(UUID executionId) {
        return List.of();
    }

    @Override
    public WorkspaceDomain getWorkspaceById(UUID executionId, UUID id) {
        return null;
    }

    @Override
    public WorkspaceDomain updateWorkspace(UUID executionId, String title, UUID id) {
        return null;
    }

    @Override
    public WorkspaceDomain changeWorkspaceOwner(UUID executionId, String userId, UUID id) {
        return null;
    }

    @Override
    public UUID deleteWorkspace(UUID executionId, UUID id) {
        return null;
    }
}
