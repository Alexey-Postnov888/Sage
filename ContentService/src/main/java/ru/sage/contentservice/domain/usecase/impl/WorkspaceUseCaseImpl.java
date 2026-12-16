package ru.sage.contentservice.domain.usecase.impl;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import ru.sage.contentservice.domain.model.WorkspaceDomain;
import ru.sage.contentservice.domain.repository.WorkspaceRepository;
//import ru.sage.contentservice.domain.security.CurrentUserProvider;
import ru.sage.contentservice.domain.usecase.WorkspaceUseCase;

import java.util.List;
import java.util.UUID;

@Service
public class WorkspaceUseCaseImpl implements WorkspaceUseCase {

//    private final CurrentUserProvider userProvider;
    private final WorkspaceRepository repository;

    @Autowired
    WorkspaceUseCaseImpl(
//            CurrentUserProvider userProvider,
            WorkspaceRepository repository) {

//        this.userProvider = userProvider;
        this.repository = repository;
    }

    @Override
    public WorkspaceDomain createWorkspace(String title, String userId) {
//        String userId = userProvider.getCurrentUserId();
        return repository.createWorkspace(userId, title);
    }

    @Override
    public List<WorkspaceDomain> getAllWorkspaces() {
        return repository.getAllWorkspaces();
    }

    @Override
    public WorkspaceDomain getWorkspaceById(UUID id) {
        return repository.getWorkspaceById(id);
    }

    @Override
    public WorkspaceDomain updateWorkspace(String title, UUID id) {
        return repository.updateWorkspace(title, id);
    }

    @Override
    public WorkspaceDomain changeWorkspaceOwner(String userId, UUID id) {
        var workspace = repository.getWorkspaceById(id);
        if (workspace == null) return null;

//        String currentUser = userProvider.getCurrentUserId();
//        if (currentUser == null || !currentUser.equals(workspace.userId())) return null;

        return repository.changeWorkspaceOwner(userId, id);
    }

    @Override
    public UUID deleteWorkspace(UUID id) {
        return repository.deleteWorkspace(id);
    }
}
