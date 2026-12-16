package ru.sage.contentservice.domain.usecase.impl;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import ru.sage.contentservice.domain.model.ProjectDomain;
import ru.sage.contentservice.domain.repository.NoteRepository;
import ru.sage.contentservice.domain.repository.ProjectRepository;
//import ru.sage.contentservice.domain.security.CurrentUserProvider;
import ru.sage.contentservice.domain.usecase.ProjectUseCase;

import java.util.List;
import java.util.UUID;

@Service
public class ProjectUseCaseImpl implements ProjectUseCase {

//    private final CurrentUserProvider userProvider;
    private final ProjectRepository repository;

    @Autowired
    ProjectUseCaseImpl(
//            CurrentUserProvider userProvider,
            ProjectRepository repository) {

//        this.userProvider = userProvider;
        this.repository = repository;
    }

    @Override
    public ProjectDomain createProject(UUID workspaceId, String userId, String title) {
//        String userId = userProvider.getCurrentUserId();
        return repository.createProject(userId, workspaceId, title);
    }

    @Override
    public List<ProjectDomain> getAllProjects(String userId) {
//        String userId = userProvider.getCurrentUserId();
        return repository.getAllProjects(userId);
    }

    @Override
    public ProjectDomain getProjectById(UUID id) {
        return repository.getProjectById(id);
    }

    @Override
    public ProjectDomain updateProject(UUID workspaceId, String title, UUID id) {
        return repository.updateProject(workspaceId, title, id);
    }

    @Override
    public ProjectDomain changeProjectOwner(String userId, UUID id) {
        var project = repository.getProjectById(id);
        if (project == null) return null;

//        String currentUser = userProvider.getCurrentUserId();
//        if (currentUser == null || !currentUser.equals(project.userId())) return null;

        return repository.changeProjectOwner(userId, id);
    }

    @Override
    public ProjectDomain changeProjectWorkspace(UUID workspaceId, UUID id) {
        var project = repository.getProjectById(id);
        if (project == null) return null;

//        String currentUser = userProvider.getCurrentUserId();
//        if (currentUser == null || !currentUser.equals(project.userId())) return null;

        return repository.changeProjectWorkspace(workspaceId, id);
    }

    @Override
    public UUID deleteProject(UUID id) {
        return repository.deleteProject(id);
    }
}
