package ru.sage.contentservice.presentation.controller;

import lombok.experimental.ExtensionMethod;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
//import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import ru.sage.contentservice.domain.usecase.ProjectMemberUseCase;
import ru.sage.contentservice.presentation.mapper.ProjectMemberMapper;
import ru.sage.contentservice.presentation.model.ProjectMemberRequest;
import ru.sage.contentservice.presentation.model.ProjectMemberResponse;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/projects/{project_id}/members")
@ExtensionMethod(ProjectMemberMapper.class)
public class ProjectMemberController {

    private final ProjectMemberUseCase projectMemberUseCase;

    @Autowired
    ProjectMemberController(ProjectMemberUseCase projectMemberUseCase) { this.projectMemberUseCase = projectMemberUseCase; }

//    @PreAuthorize("@accessSecurity.hasRoleInProject(#project_id, 'OWNER', 'EDITOR', 'VIEWER')")
    @GetMapping("/")
    public ResponseEntity<List<ProjectMemberResponse>> getAllProjectMembers(
            @PathVariable UUID project_id
    ) {
        var members = projectMemberUseCase.getAllProjectMembers(project_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(members));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInProject(#project_id, 'OWNER', 'EDITOR', 'VIEWER')")
    @GetMapping("/{member_id}")
    public ResponseEntity<ProjectMemberResponse> getProjectMemberById(
            @PathVariable UUID project_id,
            @PathVariable String member_id
    ) {
        var member = projectMemberUseCase.getProjectMemberById(project_id, member_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(member));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInProject(#project_id, 'OWNER')")
    @PostMapping("/create")
    public ResponseEntity<ProjectMemberResponse> createProjectMember(
            @PathVariable UUID project_id,
            @RequestBody ProjectMemberRequest member
    ) {
        var created = projectMemberUseCase.createProjectMember(project_id, member.userId(), member.role()).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(created));
    }

    //TODO OWNER не может снять с себя роль OWNER
//    @PreAuthorize("@accessSecurity.hasRoleInProject(#project_id, 'OWNER')")
    @PostMapping("/update")
    public ResponseEntity<ProjectMemberResponse> updateProjectMember(
            @PathVariable UUID project_id,
            @RequestBody ProjectMemberRequest member
    ) {
        var updated = projectMemberUseCase.updateProjectMember(project_id, member.userId(), member.role()).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(updated));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInProject(#project_id, 'OWNER')")
    @DeleteMapping("/delete/{member_id}")
    public ResponseEntity<UUID> deleteProjectMember(
            @PathVariable UUID project_id,
            @PathVariable String member_id
    ) {

        UUID id = projectMemberUseCase.deleteProjectMember(project_id, member_id);
        return ResponseEntity.of(Optional.ofNullable(id));
    }
}
