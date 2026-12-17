package ru.sage.contentservice.presentation.controller;

import lombok.experimental.ExtensionMethod;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
//import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
//import ru.sage.contentservice.data.security.AccessSecurity;
import ru.sage.contentservice.domain.usecase.WorkspaceUseCase;
import ru.sage.contentservice.presentation.mapper.WorkspaceMapper;
import ru.sage.contentservice.presentation.model.ProjectResponse;
import ru.sage.contentservice.presentation.model.WorkspaceRequest;
import ru.sage.contentservice.presentation.model.WorkspaceResponse;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/workspaces")
@ExtensionMethod(WorkspaceMapper.class)
public class WorkspaceController {

    private final WorkspaceUseCase workspaceUseCase;

    @Autowired
    WorkspaceController(WorkspaceUseCase workspaceUseCase
//            , AccessSecurity accessSecurity
    ) {
        this.workspaceUseCase = workspaceUseCase;
    }

    //TODO сделать проверку на доступ глубже
    @GetMapping("/")
    public ResponseEntity<List<WorkspaceResponse>> getAllWorkspaces(@RequestParam String userId) {
        var workspaces = workspaceUseCase.getAllWorkspaces(userId).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(workspaces));
    }

//    @PreAuthorize("@accessSecurity.hasAccessToWorkspace(#workspace_id)")
    @GetMapping("/{workspace_id}")
    public ResponseEntity<WorkspaceResponse> getWorkspaceById(@PathVariable UUID workspace_id) {
        var workspace = workspaceUseCase.getWorkspaceById(workspace_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(workspace));
    }

    //Может создать любой авторизованный
    @PostMapping("/create")
    public ResponseEntity<WorkspaceResponse> createWorkspace(
            @RequestBody WorkspaceRequest workspace
    ) {
        var created = workspaceUseCase.createWorkspace(workspace.title(), workspace.userId()).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(created));
    }

    //Только создатель
//    @PreAuthorize("@accessSecurity.canManageWorkspace(#workspace_id)")
    @PostMapping("/update/{workspace_id}")
    public ResponseEntity<WorkspaceResponse> updateWorkspace(@RequestBody WorkspaceRequest workspace, @PathVariable UUID workspace_id) {
        var updated = workspaceUseCase.updateWorkspace(workspace.title(), workspace_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(updated));
    }

    @PostMapping("/update-owner/{workspace_id}")
    public ResponseEntity<WorkspaceResponse> changeWorkspaceOwner(@RequestBody String userId, @PathVariable UUID workspace_id) {
        var updated = workspaceUseCase.changeWorkspaceOwner(userId, workspace_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(updated));
    }

    //Только создатель
//    @PreAuthorize("@accessSecurity.canManageWorkspace(#workspace_id)")
    @DeleteMapping("/delete/{workspace_id}")
    public ResponseEntity<UUID> deleteWorkspace(@PathVariable UUID workspace_id) {
        var id = workspaceUseCase.deleteWorkspace(workspace_id);
        return ResponseEntity.of(Optional.ofNullable(id));
    }
}
