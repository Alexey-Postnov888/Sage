package ru.sage.contentservice.domain.repository;


import ru.sage.contentservice.domain.model.ProjectDomain;

import java.util.List;
import java.util.UUID;

public interface ProjectRepository {

    List<ProjectDomain> getAllProjects(String userId);
    ProjectDomain getProjectById(UUID id);
    ProjectDomain createProject(String userId, UUID workspaceId, String title);
    ProjectDomain updateProject(UUID workspaceId, String title, UUID id);
    ProjectDomain changeProjectOwner(String userId, UUID id);
    ProjectDomain changeProjectWorkspace(UUID workspaceId, UUID id);
    UUID deleteProject(UUID id);
}
