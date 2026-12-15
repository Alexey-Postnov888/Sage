package ru.sage.contentservice.presentation.mapper;

import lombok.experimental.UtilityClass;
import ru.sage.contentservice.domain.model.ProjectMemberDomain;
import ru.sage.contentservice.presentation.model.ProjectMemberResponse;

import java.util.List;

@UtilityClass
public class ProjectMemberMapper {

    public static ProjectMemberResponse toPresentation(ProjectMemberDomain projectMember) {

        if (projectMember == null) {
            return null;
        }

        return new ProjectMemberResponse(
                projectMember.projectId(),
                projectMember.userId(),
                projectMember.role(),
                projectMember.createdAt(),
                projectMember.updatedAt()
        );
    }

    public static List<ProjectMemberResponse> toPresentation(List<ProjectMemberDomain> projectMembers) {
        return projectMembers.stream().map(x -> new ProjectMemberResponse(
                x.projectId(),
                x.userId(),
                x.role(),
                x.createdAt(),
                x.updatedAt()
        )).toList();
    }
}
