package ru.sage.contentservice.domain.repository;

import ru.sage.contentservice.domain.model.ProjectMemberDomain;

import java.util.List;
import java.util.UUID;

public interface ProjectMemberRepository {

    List<ProjectMemberDomain> getAllProjectMembers(UUID projectId);
    ProjectMemberDomain getProjectMemberById(UUID projectId, String memberId);
    ProjectMemberDomain createProjectMember(UUID projectId, String memberId, String role);
    ProjectMemberDomain updateProjectMember(UUID projectId, String memberId, String role);
    UUID deleteProjectMember(UUID projectId, String memberId);
}
