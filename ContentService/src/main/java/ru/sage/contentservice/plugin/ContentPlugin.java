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

//    @PluginCapability(
//            id = "create.note",
//            description = "Get current content"
//    )
//    void createNote(UUID projectId, UUID folderId, String title, String text) {
//        noteUseCase.createNote();
//    }

    @PluginCapability(
            id = "create.project",
            description = "Get current content"
    )
    void createProject() {
//        projectUseCase.createProject();
    }

    @PluginCapability(
            id = "create.workspace",
            description = "Get current content"
    )
    void createWorkspace() {
//        workspaceUseCase.createWorkspace();
    }
}
