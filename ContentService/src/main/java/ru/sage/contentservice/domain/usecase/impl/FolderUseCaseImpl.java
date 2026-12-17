package ru.sage.contentservice.domain.usecase.impl;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import ru.sage.contentservice.domain.model.FolderDomain;
import ru.sage.contentservice.domain.repository.FolderRepository;
//import ru.sage.contentservice.domain.security.CurrentUserProvider;
import ru.sage.contentservice.domain.usecase.FolderUseCase;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
public class FolderUseCaseImpl implements FolderUseCase {

//    private final CurrentUserProvider userProvider;
    private final FolderRepository repository;

    @Autowired
    FolderUseCaseImpl(
//            CurrentUserProvider userProvider,
            FolderRepository repository) {

//        this.userProvider = userProvider;
        this.repository = repository;
    }

    @Override
    public FolderDomain createFolder(UUID projectId, UUID parentId, String userId, String title) {
//        String userId = userProvider.getCurrentUserId();
        return repository.createFolder(userId, projectId, parentId, title);
    }

    @Override
    public List<FolderDomain> getAllFolders(String userId) {
        return repository.getAllFolders(userId);
    }

    @Override
    public FolderDomain getFolderById(UUID id) {
        return repository.getFolderById(id);
    }

    @Override
    public FolderDomain updateFolder(UUID projectId, UUID parentId, String title, UUID id) {
        return repository.updateFolder(projectId, parentId, title, id);
    }

    @Override
    public FolderDomain changeFolderOwner(String userId, UUID id) {
        var folder = repository.getFolderById(id);
        if (folder == null) return null;

//        String currentUser = userProvider.getCurrentUserId();
//        if (currentUser == null || !currentUser.equals(folder.userId())) return null;

        return repository.changeFolderOwner(userId, id);
    }

    @Override
    public UUID deleteFolder(UUID id) {
        return repository.deleteFolder(id);
    }
}
