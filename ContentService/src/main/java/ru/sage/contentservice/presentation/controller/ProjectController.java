package ru.sage.contentservice.presentation.controller;

import lombok.experimental.ExtensionMethod;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
//import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import ru.sage.contentservice.domain.usecase.ProjectUseCase;
import ru.sage.contentservice.presentation.mapper.ProjectMapper;
import ru.sage.contentservice.presentation.model.NoteResponse;
import ru.sage.contentservice.presentation.model.ProjectOwnerChangeRequest;
import ru.sage.contentservice.presentation.model.ProjectRequest;
import ru.sage.contentservice.presentation.model.ProjectResponse;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/projects")
@ExtensionMethod(ProjectMapper.class)
public class ProjectController {

    private final ProjectUseCase projectUseCase;

    @Autowired
    ProjectController(ProjectUseCase projectUseCase) { this.projectUseCase = projectUseCase; }

    //TODO сделать проверку на доступ глубже
    @GetMapping("/")
    public ResponseEntity<List<ProjectResponse>> getAllProjects(
            @RequestParam String userId
    ) {
        var projects = projectUseCase.getAllProjects(userId).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(projects));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInProject(#project_id, 'OWNER', 'EDITOR', 'VIEWER')")
    @GetMapping("/{project_id}")
    public ResponseEntity<ProjectResponse> getProjectById(@PathVariable UUID project_id) {
        var project = projectUseCase.getProjectById(project_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(project));
    }

//    @PreAuthorize("@accessSecurity.canManageWorkspace(#project.workspaceId())")
    @PostMapping("/create")
    public ResponseEntity<ProjectResponse> createProject(
            @RequestBody ProjectRequest project
    ) {
        var created = projectUseCase.createProject(project.workspaceId(), project.userId(), project.title()).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(created));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInProject(#project_id, 'OWNER', 'EDITOR')")
    @PostMapping("/update/{project_id}")
    public ResponseEntity<ProjectResponse> updateProject(@RequestBody ProjectRequest project, @PathVariable UUID project_id) {
        var updated = projectUseCase.updateProject(project.workspaceId(), project.title(), project_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(updated));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInProject(#project_id, 'OWNER')")
    @PostMapping("/update-owner/{project_id}")
    public ResponseEntity<ProjectResponse> changeProjectOwner(
            @RequestBody ProjectOwnerChangeRequest project,
            @PathVariable UUID project_id
    ) {
        var updated = projectUseCase.changeProjectOwner(project.userId(), project_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(updated));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInProject(#project_id, 'OWNER') && @accessSecurity.canManageWorkspace(#project.workspaceId())")
    @PostMapping("/update-workspace/{project_id}")
    public ResponseEntity<ProjectResponse> changeProjectWorkspace(
            @RequestBody ProjectRequest project,
            @PathVariable UUID project_id
    ) {
        var updated = projectUseCase.changeProjectWorkspace(project.workspaceId(), project_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(updated));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInProject(#project_id, 'OWNER')")
    @DeleteMapping("/delete/{project_id}")
    public ResponseEntity<UUID> deleteProject(@PathVariable UUID project_id) {

        UUID id = projectUseCase.deleteProject(project_id);
        return ResponseEntity.of(Optional.ofNullable(id));
    }
}
