package ru.sage.contentservice.domain.repository;

import ru.sage.contentservice.domain.model.WorkspaceDomain;

import java.util.List;
import java.util.UUID;

public interface WorkspaceRepository {

    List<WorkspaceDomain> getAllWorkspaces(String userId);
    WorkspaceDomain getWorkspaceById(UUID id);
    WorkspaceDomain createWorkspace(String userId, String title);
    WorkspaceDomain updateWorkspace(String title, UUID id);
    WorkspaceDomain changeWorkspaceOwner(String userId, UUID id);
    UUID deleteWorkspace(UUID id);
}
