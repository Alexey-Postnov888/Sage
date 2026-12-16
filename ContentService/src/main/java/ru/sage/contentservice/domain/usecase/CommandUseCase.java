package ru.sage.contentservice.domain.usecase;

import ru.sage.contentservice.domain.model.WorkspaceDomain;

import java.util.List;
import java.util.UUID;

public interface CommandUseCase {

    WorkspaceDomain createWorkspace(UUID executionId, String title, String userId);
    List<WorkspaceDomain> getAllWorkspaces(UUID executionId);
    WorkspaceDomain getWorkspaceById(UUID executionId, UUID id);
    WorkspaceDomain updateWorkspace(UUID executionId, String title, UUID id);
    WorkspaceDomain changeWorkspaceOwner(UUID executionId, String userId, UUID id);
    UUID deleteWorkspace(UUID executionId, UUID id);
}
