package ru.sage.contentservice.domain.usecase;

import ru.sage.contentservice.domain.model.ProjectDomain;

import java.util.List;
import java.util.UUID;

public interface ProjectUseCase {

    ProjectDomain createProject(UUID workspaceId, String userId, String title);
    List<ProjectDomain> getAllProjects(String userId);
    ProjectDomain getProjectById(UUID id);
    ProjectDomain updateProject(UUID workspaceId, String title, UUID id);
    ProjectDomain changeProjectOwner(String userId, UUID id);
    ProjectDomain changeProjectWorkspace(UUID workspaceId, UUID id);
    UUID deleteProject(UUID id);
}
