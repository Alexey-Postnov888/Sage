package ru.sage.contentservice.domain.usecase;

import ru.sage.contentservice.domain.model.*;

import java.util.List;
import java.util.UUID;

public interface CommandUseCase {

    void sendCallback(UUID executionId, Object obj);

    WorkspaceDomain createWorkspace(UUID executionId, String title, String userId);

    List<WorkspaceDomain> getAllWorkspaces(UUID executionId, String userId);
    WorkspaceDomain getWorkspaceById(UUID executionId, UUID id);
    WorkspaceDomain updateWorkspace(UUID executionId, String title, UUID id);
    WorkspaceDomain changeWorkspaceOwner(UUID executionId, String userId, UUID id);
    UUID deleteWorkspace(UUID executionId, UUID id);
    ProjectDomain createProject(UUID executionId, UUID workspaceId, String userId, String title);
    List<ProjectDomain> getAllProjects(UUID executionId, String userId);
    ProjectDomain getProjectById(UUID executionId, UUID id);
    ProjectDomain updateProject(UUID executionId, UUID workspaceId, String title, UUID id);
    ProjectDomain changeProjectOwner(UUID executionId, String userId, UUID id);
    ProjectDomain changeProjectWorkspace(UUID executionId, UUID workspaceId, UUID id);
    UUID deleteProject(UUID executionId, UUID id);
    FolderDomain createFolder(UUID executionId, UUID projectId, UUID parentId, String userId, String title);
    List<FolderDomain> getAllFolders(UUID executionId, String userId);
    FolderDomain getFolderById(UUID executionId, UUID id);
    FolderDomain updateFolder(UUID executionId, UUID projectId, UUID parentId, String title, UUID id);
    FolderDomain changeFolderOwner(UUID executionId, String userId, UUID id);
    UUID deleteFolder(UUID executionId, UUID id);
    NoteDomain createNote(UUID executionId, UUID projectId, UUID folderId, String userId, String title, String text);
    List<NoteDomain> getAllNotes(UUID executionId, String userId);
    NoteDomain getNoteById(UUID executionId, UUID id);
    NoteDomain updateNote(UUID executionId, UUID projectId, UUID folderId, String title, String text, UUID id);
    NoteDomain changeNoteOwner(UUID executionId, String userId, UUID id);
    UUID deleteNote(UUID executionId, UUID id);
    List<ProjectMemberDomain> getAllProjectMembers(UUID executionId, UUID projectId);
    ProjectMemberDomain getProjectMemberById(UUID executionId, UUID projectId, String memberId);
    ProjectMemberDomain createProjectMember(UUID executionId, UUID projectId, String memberId, String role);
    ProjectMemberDomain updateProjectMember(UUID executionId, UUID projectId, String memberId, String role);
    UUID deleteProjectMember(UUID executionId, UUID projectId, String memberId);
}
