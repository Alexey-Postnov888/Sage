package ru.sage.contentservice.plugin;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import ru.sage.contentservice.domain.usecase.NoteUseCase;
import ru.sage.contentservice.domain.usecase.ProjectUseCase;
import ru.sage.contentservice.domain.usecase.WorkspaceUseCase;
import ru.sage.pluginregistry.annotation.PluginCapability;
import ru.sage.pluginregistry.annotation.PluginDefinition;

import java.util.UUID;

@Service
@PluginDefinition(
        id = "content-plugin",
        name = "Content Plugin",
        version = "1.0.0",
        description = "Provides content information"
)
public class ContentPlugin {

    private final NoteUseCase noteUseCase;
    private final ProjectUseCase projectUseCase;
    private final WorkspaceUseCase workspaceUseCase;

    @Autowired
    public ContentPlugin(NoteUseCase noteUseCase, ProjectUseCase projectUseCase, WorkspaceUseCase workspaceUseCase) {
        this.noteUseCase = noteUseCase;
        this.projectUseCase = projectUseCase;
        this.workspaceUseCase = workspaceUseCase;
    }

    @PluginCapability(
            id = "create.workspace",
            description = "Create a new workspace"
    )
    void createWorkspace() {
    }

    @PluginCapability(
            id = "get.all.workspaces",
            description = "Get all workspaces"
    )
    void getAllWorkspaces() {
    }

    @PluginCapability(
            id = "get.workspace.by.id",
            description = "Get workspace by id"
    )
    void getWorkspaceById() {
    }

    @PluginCapability(
            id = "update.workspace",
            description = "Update workspace title"
    )
    void updateWorkspace() {
    }

    @PluginCapability(
            id = "change.workspace.owner",
            description = "Change workspace owner"
    )
    void changeWorkspaceOwner() {
    }

    @PluginCapability(
            id = "delete.workspace",
            description = "Delete workspace by id"
    )
    void deleteWorkspace() {
    }

    @PluginCapability(
            id = "create.project",
            description = "Create a new project in workspace"
    )
    void createProject() {
    }

    @PluginCapability(
            id = "get.all.projects",
            description = "Get all projects for user"
    )
    void getAllProjects() {
    }

    @PluginCapability(
            id = "get.project.by.id",
            description = "Get project by id"
    )
    void getProjectById() {
    }

    @PluginCapability(
            id = "update.project",
            description = "Update project title"
    )
    void updateProject() {
    }

    @PluginCapability(
            id = "change.project.owner",
            description = "Change project owner"
    )
    void changeProjectOwner() {
    }

    @PluginCapability(
            id = "change.project.workspace",
            description = "Move project to another workspace"
    )
    void changeProjectWorkspace() {
    }

    @PluginCapability(
            id = "delete.project",
            description = "Delete project by id"
    )
    void deleteProject() {
    }

    @PluginCapability(
            id = "create.folder",
            description = "Create a new folder in project"
    )
    void createFolder() {
    }

    @PluginCapability(
            id = "get.all.folders",
            description = "Get all folders"
    )
    void getAllFolders() {
    }

    @PluginCapability(
            id = "get.folder.by.id",
            description = "Get folder by id"
    )
    void getFolderById() {
    }

    @PluginCapability(
            id = "update.folder",
            description = "Update folder title"
    )
    void updateFolder() {
    }

    @PluginCapability(
            id = "change.folder.owner",
            description = "Change folder owner"
    )
    void changeFolderOwner() {
    }

    @PluginCapability(
            id = "delete.folder",
            description = "Delete folder by id"
    )
    void deleteFolder() {
    }

    @PluginCapability(
            id = "create.note",
            description = "Create a new note in folder"
    )
    void createNote() {
    }

    @PluginCapability(
            id = "get.all.notes",
            description = "Get all notes"
    )
    void getAllNotes() {
    }

    @PluginCapability(
            id = "get.note.by.id",
            description = "Get note by id"
    )
    void getNoteById() {
    }

    @PluginCapability(
            id = "update.note",
            description = "Update note title and text"
    )
    void updateNote() {
    }

    @PluginCapability(
            id = "change.note.owner",
            description = "Change note owner"
    )
    void changeNoteOwner() {
    }

    @PluginCapability(
            id = "delete.note",
            description = "Delete note by id"
    )
    void deleteNote() {
    }

    @PluginCapability(
            id = "get.all.project.members",
            description = "Get all members of project"
    )
    void getAllProjectMembers() {
    }

    @PluginCapability(
            id = "get.project.member.by.id",
            description = "Get project member by member id"
    )
    void getProjectMemberById() {
    }

    @PluginCapability(
            id = "create.project.member",
            description = "Add member to project"
    )
    void createProjectMember() {
    }

    @PluginCapability(
            id = "update.project.member",
            description = "Update project member role"
    )
    void updateProjectMember() {
    }

    @PluginCapability(
            id = "delete.project.member",
            description = "Remove member from project"
    )
    void deleteProjectMember() {
    }
}
