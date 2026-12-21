package ru.sage.contentservice.presentation.controller;

import org.springframework.core.task.TaskExecutor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import ru.sage.contentservice.domain.usecase.CommandUseCase;
import ru.sage.contentservice.presentation.model.CommandRequest;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/commands")
public class CommandController {

    private final CommandUseCase commandUseCase;
    private final TaskExecutor commandExecutor;

    public CommandController(CommandUseCase commandUseCase, TaskExecutor commandExecutor) {
        this.commandUseCase = commandUseCase;
        this.commandExecutor = commandExecutor;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void commandResolve(@RequestBody CommandRequest request) {
        switch (request.capabilityId()) {
            case "create.workspace":
                commandExecutor.execute(() ->
                        commandUseCase.createWorkspace(
                                request.executionId(),
                                request.payload().get("title").asString(),
                                request.payload().get("userId").asString()
                        )
                );
                break;

            case "get.all.workspaces":
                commandExecutor.execute(() ->
                        commandUseCase.getAllWorkspaces(
                                request.executionId(),
                                request.payload().get("userId").asString()
                        )
                );
                break;

            case "get.workspace.by.id":
                commandExecutor.execute(() ->
                        commandUseCase.getWorkspaceById(
                                request.executionId(),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "update.workspace":
                commandExecutor.execute(() ->
                        commandUseCase.updateWorkspace(
                                request.executionId(),
                                request.payload().get("title").asString(),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "change.workspace.owner":
                commandExecutor.execute(() ->
                        commandUseCase.changeWorkspaceOwner(
                                request.executionId(),
                                request.payload().get("userId").asString(),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "delete.workspace":
                commandExecutor.execute(() ->
                        commandUseCase.deleteWorkspace(
                                request.executionId(),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "create.project":
                commandExecutor.execute(() ->
                        commandUseCase.createProject(
                                request.executionId(),
                                UUID.fromString(request.payload().get("workspaceId").asText()),
                                request.payload().get("userId").asString(),
                                request.payload().get("title").asString()
                        )
                );
                break;

            case "get.all.projects":
                commandExecutor.execute(() ->
                        commandUseCase.getAllProjects(
                                request.executionId(),
                                request.payload().get("userId").asString()
                        )
                );
                break;

            case "get.project.by.id":
                commandExecutor.execute(() ->
                        commandUseCase.getProjectById(
                                request.executionId(),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "update.project":
                commandExecutor.execute(() ->
                        commandUseCase.updateProject(
                                request.executionId(),
                                UUID.fromString(request.payload().get("workspaceId").asText()),
                                request.payload().get("title").asString(),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "change.project.owner":
                commandExecutor.execute(() ->
                        commandUseCase.changeProjectOwner(
                                request.executionId(),
                                request.payload().get("userId").asString(),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "change.project.workspace":
                commandExecutor.execute(() ->
                        commandUseCase.changeProjectWorkspace(
                                request.executionId(),
                                UUID.fromString(request.payload().get("workspaceId").asText()),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "delete.project":
                commandExecutor.execute(() ->
                        commandUseCase.deleteProject(
                                request.executionId(),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "create.folder":
                commandExecutor.execute(() -> {
                    var payloadParentId = request.payload().get("parentId");
                    String parentId = payloadParentId == null ? "" : payloadParentId.asText("");
                    UUID pId = parentId.isBlank() ? null : UUID.fromString(parentId);
                    commandUseCase.createFolder(
                                request.executionId(),
                                UUID.fromString(request.payload().get("projectId").asText()),
                                pId,
                                request.payload().get("userId").asString(),
                                request.payload().get("title").asString()
                        );
                }
                );
                break;

            case "get.all.folders":
                commandExecutor.execute(() ->
                        commandUseCase.getAllFolders(
                                request.executionId(),
                                request.payload().get("userId").asString()
                        )
                );
                break;

            case "get.folder.by.id":
                commandExecutor.execute(() ->
                        commandUseCase.getFolderById(
                                request.executionId(),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "update.folder":
                commandExecutor.execute(() -> {
                    var payloadParentId = request.payload().get("parentId");
                    String parentId = payloadParentId == null ? "" : payloadParentId.asText("");
                    UUID pId = parentId.isBlank() ? null : UUID.fromString(parentId);
                    commandUseCase.updateFolder(
                                request.executionId(),
                                UUID.fromString(request.payload().get("projectId").asText()),
                                pId,
                                request.payload().get("title").asString(),
                                UUID.fromString(request.payload().get("id").asText())
                        );
                }
                );
                break;

            case "change.folder.owner":
                commandExecutor.execute(() ->
                        commandUseCase.changeFolderOwner(
                                request.executionId(),
                                request.payload().get("userId").asString(),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "delete.folder":
                commandExecutor.execute(() ->
                        commandUseCase.deleteFolder(
                                request.executionId(),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "create.note":
                commandExecutor.execute(() -> {
                    var payloadFolderId = request.payload().get("folderId");
                    String folderId = payloadFolderId == null ? "" : payloadFolderId.asText("");
                    UUID fId = folderId.isBlank() ? null : UUID.fromString(folderId);
                    commandUseCase.createNote(
                                request.executionId(),
                                UUID.fromString(request.payload().get("projectId").asText()),
                                fId,
                                request.payload().get("userId").asString(),
                                request.payload().get("title").asString(),
                                request.payload().get("text").asString()
                        );
                }
                );
                break;

            case "get.all.notes":
                commandExecutor.execute(() ->
                        commandUseCase.getAllNotes(
                                request.executionId(),
                                request.payload().get("userId").asString()
                        )
                );
                break;

            case "get.note.by.id":
                commandExecutor.execute(() ->
                        commandUseCase.getNoteById(
                                request.executionId(),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "update.note":
                commandExecutor.execute(() -> {
                    var payloadFolderId = request.payload().get("folderId");
                    String folderId = payloadFolderId == null ? "" : payloadFolderId.asText("");
                    UUID fId = folderId.isBlank() ? null : UUID.fromString(folderId);
                    commandUseCase.updateNote(
                                request.executionId(),
                                UUID.fromString(request.payload().get("projectId").asText()),
                                fId,
                                request.payload().get("title").asString(),
                                request.payload().get("text").asString(),
                                UUID.fromString(request.payload().get("id").asText())
                        );
                }
                );
                break;

            case "change.note.owner":
                commandExecutor.execute(() ->
                        commandUseCase.changeNoteOwner(
                                request.executionId(),
                                request.payload().get("userId").asString(),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "delete.note":
                commandExecutor.execute(() ->
                        commandUseCase.deleteNote(
                                request.executionId(),
                                UUID.fromString(request.payload().get("id").asText())
                        )
                );
                break;

            case "get.all.project.members":
                commandExecutor.execute(() ->
                        commandUseCase.getAllProjectMembers(
                                request.executionId(),
                                UUID.fromString(request.payload().get("projectId").asText())
                        )
                );
                break;

            case "get.project.member.by.id":
                commandExecutor.execute(() ->
                        commandUseCase.getProjectMemberById(
                                request.executionId(),
                                UUID.fromString(request.payload().get("projectId").asText()),
                                request.payload().get("memberId").asString()
                        )
                );
                break;

            case "create.project.member":
                commandExecutor.execute(() ->
                        commandUseCase.createProjectMember(
                                request.executionId(),
                                UUID.fromString(request.payload().get("projectId").asText()),
                                request.payload().get("memberId").asString(),
                                request.payload().get("role").asString()
                        )
                );
                break;

            case "update.project.member":
                commandExecutor.execute(() ->
                        commandUseCase.updateProjectMember(
                                request.executionId(),
                                UUID.fromString(request.payload().get("projectId").asText()),
                                request.payload().get("memberId").asString(),
                                request.payload().get("role").asString()
                        )
                );
                break;

            case "delete.project.member":
                commandExecutor.execute(() ->
                        commandUseCase.deleteProjectMember(
                                request.executionId(),
                                UUID.fromString(request.payload().get("projectId").asText()),
                                request.payload().get("memberId").asString()
                        )
                );
                break;

            default:
                throw new IllegalArgumentException("Unknown capabilityId: " + request.capabilityId());
        }
    }
}
