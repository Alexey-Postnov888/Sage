package ru.sage.contentservice.domain.repository;

import ru.sage.contentservice.domain.model.FolderDomain;

import java.util.List;
import java.util.UUID;

public interface FolderRepository {
    List<FolderDomain> getAllFolders(String userId);
    FolderDomain getFolderById(UUID id);
    FolderDomain createFolder(String userId, UUID projectId, UUID parentId, String title);
    FolderDomain updateFolder(UUID projectId, UUID parentId, String title, UUID id);
    FolderDomain changeFolderOwner(String userId, UUID id);
    UUID deleteFolder(UUID id);
}
