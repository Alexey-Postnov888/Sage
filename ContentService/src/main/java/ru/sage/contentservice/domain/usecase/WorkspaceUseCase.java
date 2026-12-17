package ru.sage.contentservice.domain.usecase;

import ru.sage.contentservice.domain.model.WorkspaceDomain;

import java.util.List;
import java.util.UUID;

public interface WorkspaceUseCase {

    WorkspaceDomain createWorkspace(String title, String userId);
    List<WorkspaceDomain> getAllWorkspaces(String userId);
    WorkspaceDomain getWorkspaceById(UUID id);
    WorkspaceDomain updateWorkspace(String title, UUID id);
    WorkspaceDomain changeWorkspaceOwner(String userId, UUID id);
    UUID deleteWorkspace(UUID id);
}
