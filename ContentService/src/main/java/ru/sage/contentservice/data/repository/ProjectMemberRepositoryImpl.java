package ru.sage.contentservice.data.repository;

import org.jooq.DSLContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;
import ru.sage.contentservice.data.model.db.ProjectMemberEntity;
import ru.sage.contentservice.domain.model.ProjectMemberDomain;
import ru.sage.contentservice.domain.repository.ProjectMemberRepository;

import java.util.List;
import java.util.UUID;

@Repository
public class ProjectMemberRepositoryImpl implements ProjectMemberRepository {

    private final DSLContext dslContext;

    @Autowired
    ProjectMemberRepositoryImpl(DSLContext dslContext) { this.dslContext = dslContext; }

    @Override
    public List<ProjectMemberDomain> getAllProjectMembers(UUID projectId) {
        return dslContext.selectFrom(ProjectMemberEntity.TABLE)
                .where(ProjectMemberEntity.projectId.eq(projectId))
                .fetchInto(ProjectMemberDomain.class);
    }

    @Override
    public ProjectMemberDomain getProjectMemberById(UUID projectId, String memberId) {
        return dslContext.selectFrom(ProjectMemberEntity.TABLE)
                .where(ProjectMemberEntity.projectId.eq(projectId))
                .and(ProjectMemberEntity.userId.eq(memberId))
                .fetchOneInto(ProjectMemberDomain.class);
    }

    @Override
    public ProjectMemberDomain createProjectMember(UUID projectId, String memberId, String role) {
        return dslContext.insertInto(ProjectMemberEntity.TABLE)
                .set(ProjectMemberEntity.projectId, projectId)
                .set(ProjectMemberEntity.userId, memberId)
                .set(ProjectMemberEntity.role, role)
                .returningResult(ProjectMemberEntity.FIELDS)
                .fetchOneInto(ProjectMemberDomain.class);
    }

    @Override
    public ProjectMemberDomain updateProjectMember(UUID projectId, String memberId, String role) {
        var update = dslContext.updateQuery(ProjectMemberEntity.TABLE);

        if (role != null) {
            update.addValue(ProjectMemberEntity.role, role);
        }

        update.addConditions(ProjectMemberEntity.projectId.equal(projectId));
        update.addConditions(ProjectMemberEntity.userId.equal(memberId));
        update.addConditions(ProjectMemberEntity.role.notEqual("OWNER"));
        update.setReturning(ProjectMemberEntity.FIELDS);

        update.execute();

        var record = update.getReturnedRecord();
        return record != null ? record.into(ProjectMemberDomain.class) : null;
    }

    @Override
    public UUID deleteProjectMember(UUID projectId, String memberId) {
        return dslContext.deleteFrom(ProjectMemberEntity.TABLE)
                .where(ProjectMemberEntity.projectId.eq(projectId))
                .and(ProjectMemberEntity.userId.eq(memberId))
                .returningResult(ProjectMemberEntity.projectId)
                .fetchOneInto(UUID.class);
    }
}
