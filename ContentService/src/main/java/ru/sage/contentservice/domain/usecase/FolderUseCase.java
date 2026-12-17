package ru.sage.contentservice.domain.usecase;

import ru.sage.contentservice.domain.model.FolderDomain;

import java.util.List;
import java.util.UUID;

public interface FolderUseCase {

    FolderDomain createFolder(UUID projectId, UUID parentId, String userId, String title);
    List<FolderDomain> getAllFolders(String userId);
    FolderDomain getFolderById(UUID id);
    FolderDomain updateFolder(UUID projectId, UUID parentId, String title, UUID id);
    FolderDomain changeFolderOwner(String userId, UUID id);
    UUID deleteFolder(UUID id);
}
