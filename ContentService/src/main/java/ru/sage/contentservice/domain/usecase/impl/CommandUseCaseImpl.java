package ru.sage.contentservice.domain.usecase.impl;

import org.springframework.stereotype.Service;
import ru.sage.contentservice.data.clent.CommandClient;
import ru.sage.contentservice.domain.model.*;
import ru.sage.contentservice.domain.usecase.*;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class CommandUseCaseImpl implements CommandUseCase {

    private final CommandClient commandClient;
    private final ObjectMapper mapper;
    private final WorkspaceUseCase workspaceUseCase;
    private final ProjectUseCase projectUseCase;
    private final FolderUseCase folderUseCase;
    private final NoteUseCase noteUseCase;
    private final ProjectMemberUseCase projectMemberUseCase;

    public CommandUseCaseImpl(CommandClient commandClient, ObjectMapper mapper, WorkspaceUseCase workspaceUseCase, ProjectUseCase projectUseCase, FolderUseCase folderUseCase, NoteUseCase noteUseCase, ProjectMemberUseCase projectMemberUseCase) {
        this.commandClient = commandClient;
        this.mapper = mapper;
        this.workspaceUseCase = workspaceUseCase;
        this.projectUseCase = projectUseCase;
        this.folderUseCase = folderUseCase;
        this.noteUseCase = noteUseCase;
        this.projectMemberUseCase = projectMemberUseCase;
    }


    @Override
    public void sendCallback(UUID executionId, Object obj) {

        if (obj != null) {
            commandClient.sendCommandCallback(
                    executionId,
                    "SUCCESS",
                    Optional.of(mapper.valueToTree(obj)),
                    Optional.of(""));
        } else {
            commandClient.sendCommandCallback(
                    executionId,
                    "FAILED",
                    Optional.empty(),
                    Optional.of("Object is null"));
        }
    }

    @Override
    public WorkspaceDomain createWorkspace(UUID executionId, String title, String userId) {
        var workspace = workspaceUseCase.createWorkspace(title, userId);

        sendCallback(executionId, workspace);

        return workspace;
    }

    @Override
    public List<WorkspaceDomain> getAllWorkspaces(UUID executionId, String userId) {

        var workspaces = workspaceUseCase.getAllWorkspaces(userId);
        sendCallback(executionId, workspaces);
        return workspaces;
    }

    @Override
    public WorkspaceDomain getWorkspaceById(UUID executionId, UUID id) {

        var workspace = workspaceUseCase.getWorkspaceById(id);
        sendCallback(executionId, id);
        return workspace;
    }

    @Override
    public WorkspaceDomain updateWorkspace(UUID executionId, String title, UUID id) {
        var workspace = workspaceUseCase.updateWorkspace(title, id);
        sendCallback(executionId, workspace);
        return workspace;
    }

    @Override
    public WorkspaceDomain changeWorkspaceOwner(UUID executionId, String userId, UUID id) {
        var workspace = workspaceUseCase.changeWorkspaceOwner(userId, id);
        sendCallback(executionId, workspace);
        return workspace;
    }

    @Override
    public UUID deleteWorkspace(UUID executionId, UUID id) {
        var deletedId = workspaceUseCase.deleteWorkspace(id);
        sendCallback(executionId, deletedId);
        return deletedId;
    }

    @Override
    public ProjectDomain createProject(UUID executionId, UUID workspaceId, String userId, String title) {
        var project = projectUseCase.createProject(workspaceId, userId, title);
        sendCallback(executionId, project);
        return project;
    }

    @Override
    public List<ProjectDomain> getAllProjects(UUID executionId, String userId) {
        var projects = projectUseCase.getAllProjects(userId);
        sendCallback(executionId, projects);
        return projects;
    }

    @Override
    public ProjectDomain getProjectById(UUID executionId, UUID id) {
        var project = projectUseCase.getProjectById(id);
        sendCallback(executionId, project);
        return project;
    }

    @Override
    public ProjectDomain updateProject(UUID executionId, UUID workspaceId, String title, UUID id) {
        var project = projectUseCase.updateProject(workspaceId, title, id);
        sendCallback(executionId, project);
        return project;
    }

    @Override
    public ProjectDomain changeProjectOwner(UUID executionId, String userId, UUID id) {
        var project = projectUseCase.changeProjectOwner(userId, id);
        sendCallback(executionId, project);
        return project;
    }

    @Override
    public ProjectDomain changeProjectWorkspace(UUID executionId, UUID workspaceId, UUID id) {
        var project = projectUseCase.changeProjectWorkspace(workspaceId, id);
        sendCallback(executionId, project);
        return project;
    }

    @Override
    public UUID deleteProject(UUID executionId, UUID id) {
        var deletedId = projectUseCase.deleteProject(id);
        sendCallback(executionId, deletedId);
        return deletedId;
    }

    @Override
    public FolderDomain createFolder(UUID executionId, UUID projectId, UUID parentId, String userId, String title) {
        var folder = folderUseCase.createFolder(projectId, parentId, userId, title);
        sendCallback(executionId, folder);
        return folder;
    }

    @Override
    public List<FolderDomain> getAllFolders(UUID executionId, String userId) {
        var folders = folderUseCase.getAllFolders(userId);
        sendCallback(executionId, folders);
        return folders;
    }

    @Override
    public FolderDomain getFolderById(UUID executionId, UUID id) {
        var folder = folderUseCase.getFolderById(id);
        sendCallback(executionId, folder);
        return folder;
    }

    @Override
    public FolderDomain updateFolder(UUID executionId, UUID projectId, UUID parentId, String title, UUID id) {
        var folder = folderUseCase.updateFolder(projectId, parentId, title, id);
        sendCallback(executionId, folder);
        return folder;
    }

    @Override
    public FolderDomain changeFolderOwner(UUID executionId, String userId, UUID id) {
        var folder = folderUseCase.changeFolderOwner(userId, id);
        sendCallback(executionId, folder);
        return folder;
    }

    @Override
    public UUID deleteFolder(UUID executionId, UUID id) {
        var deletedId = folderUseCase.deleteFolder(id);
        sendCallback(executionId, deletedId);
        return deletedId;
    }

    @Override
    public NoteDomain createNote(UUID executionId, UUID projectId, UUID folderId, String userId, String title, String text) {
        var note = noteUseCase.createNote(projectId, folderId, userId, title, text);
        sendCallback(executionId, note);
        return note;
    }

    @Override
    public List<NoteDomain> getAllNotes(UUID executionId, String userId) {
        var notes = noteUseCase.getAllNotes(userId);
        sendCallback(executionId, notes);
        return notes;
    }

    @Override
    public NoteDomain getNoteById(UUID executionId, UUID id) {
        var note = noteUseCase.getNoteById(id);
        sendCallback(executionId, note);
        return note;
    }

    @Override
    public NoteDomain updateNote(UUID executionId, UUID projectId, UUID folderId, String title, String text, UUID id) {
        var note = noteUseCase.updateNote(projectId, folderId, title, text, id);
        sendCallback(executionId, note);
        return note;
    }

    @Override
    public NoteDomain changeNoteOwner(UUID executionId, String userId, UUID id) {
        var note = noteUseCase.changeNoteOwner(userId, id);
        sendCallback(executionId, note);
        return note;
    }

    @Override
    public UUID deleteNote(UUID executionId, UUID id) {
        var deletedId = noteUseCase.deleteNote(id);
        sendCallback(executionId, deletedId);
        return deletedId;
    }

    @Override
    public List<ProjectMemberDomain> getAllProjectMembers(UUID executionId, UUID projectId) {
        var members = projectMemberUseCase.getAllProjectMembers(projectId);
        sendCallback(executionId, members);
        return members;
    }

    @Override
    public ProjectMemberDomain getProjectMemberById(UUID executionId, UUID projectId, String memberId) {
        var member = projectMemberUseCase.getProjectMemberById(projectId, memberId);
        sendCallback(executionId, member);
        return member;
    }

    @Override
    public ProjectMemberDomain createProjectMember(UUID executionId, UUID projectId, String memberId, String role) {
        var member = projectMemberUseCase.createProjectMember(projectId, memberId, role);
        sendCallback(executionId, member);
        return member;
    }

    @Override
    public ProjectMemberDomain updateProjectMember(UUID executionId, UUID projectId, String memberId, String role) {
        var member = projectMemberUseCase.updateProjectMember(projectId, memberId, role);
        sendCallback(executionId, member);
        return member;
    }

    @Override
    public UUID deleteProjectMember(UUID executionId, UUID projectId, String memberId) {
        var deletedId = projectMemberUseCase.deleteProjectMember(projectId, memberId);
        sendCallback(executionId, deletedId);
        return deletedId;
    }
}
