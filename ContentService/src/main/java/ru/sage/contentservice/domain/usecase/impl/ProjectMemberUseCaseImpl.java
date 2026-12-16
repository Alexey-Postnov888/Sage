package ru.sage.contentservice.domain.usecase.impl;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import ru.sage.contentservice.domain.model.ProjectMemberDomain;
import ru.sage.contentservice.domain.repository.ProjectMemberRepository;
//import ru.sage.contentservice.domain.security.CurrentUserProvider;
import ru.sage.contentservice.domain.usecase.ProjectMemberUseCase;

import java.util.List;
import java.util.UUID;

@Service
public class ProjectMemberUseCaseImpl implements ProjectMemberUseCase {

//    private final CurrentUserProvider userProvider;
    private final ProjectMemberRepository repository;

    @Autowired
    ProjectMemberUseCaseImpl(
//            CurrentUserProvider userProvider,
            ProjectMemberRepository repository) {

//        this.userProvider = userProvider;
        this.repository = repository;
    }

    @Override
    public List<ProjectMemberDomain> getAllProjectMembers(UUID projectId) {
        return repository.getAllProjectMembers(projectId);
    }

    @Override
    public ProjectMemberDomain getProjectMemberById(UUID projectId, String memberId) {
        return repository.getProjectMemberById(projectId, memberId);
    }

    @Override
    public ProjectMemberDomain createProjectMember(UUID projectId, String memberId, String role) {
        return repository.createProjectMember(projectId, memberId, role);
    }

    @Override
    public ProjectMemberDomain updateProjectMember(UUID projectId, String memberId, String role) {
        return repository.updateProjectMember(projectId, memberId, role);
    }

    @Override
    public UUID deleteProjectMember(UUID projectId, String memberId) {
        return repository.deleteProjectMember(projectId, memberId);
    }
}
