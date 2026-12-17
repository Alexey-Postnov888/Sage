package ru.sage.contentservice.data.repository;

import org.jooq.DSLContext;
import org.jooq.impl.DSL;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;
import ru.sage.contentservice.data.model.db.NoteEntity;
import ru.sage.contentservice.data.model.db.ProjectEntity;
import ru.sage.contentservice.data.model.db.ProjectMemberEntity;
import ru.sage.contentservice.domain.model.NoteDomain;
import ru.sage.contentservice.domain.model.ProjectDomain;
import ru.sage.contentservice.domain.repository.ProjectRepository;

import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Repository
public class ProjectRepositoryImpl implements ProjectRepository {

    private final DSLContext dslContext;

    @Autowired
    ProjectRepositoryImpl(DSLContext dslContext) { this.dslContext = dslContext; }

    @Override
    public List<ProjectDomain> getAllProjects(String userId) {
        return dslContext.select(Arrays.stream(ProjectEntity.FIELDS)
                        .map(x -> DSL.field("p." + x.toString())).toList())
                .from(ProjectEntity.TABLE.as("p"))
                .join(ProjectMemberEntity.TABLE.as("pm"))
                .on(ProjectEntity.id.eq(ProjectMemberEntity.projectId))
                .where(ProjectMemberEntity.userId.as(DSL.field("pm.user_id")).eq(userId))
                .fetchInto(ProjectDomain.class);
    }

    @Override
    public ProjectDomain getProjectById(UUID id) {

        return dslContext.select().from(ProjectEntity.TABLE)
                .where(ProjectEntity.id.equal(id))
                .fetchOneInto(ProjectDomain.class);
    }

    @Override
    public ProjectDomain createProject(String userId, UUID workspaceId, String title) {

        return dslContext.insertInto(ProjectEntity.TABLE)
                .set(ProjectEntity.userId, userId)
                .set(ProjectEntity.workspaceId, workspaceId)
                .set(ProjectEntity.title, title)
                .returningResult(ProjectEntity.FIELDS)
                .fetchOneInto(ProjectDomain.class);
    }

    @Override
    public ProjectDomain updateProject(UUID workspaceId, String title, UUID id) {

        var update = dslContext.updateQuery(ProjectEntity.TABLE);

        if (workspaceId != null) {
            update.addValue(ProjectEntity.workspaceId, workspaceId);
        }
        if (title != null) {
            update.addValue(ProjectEntity.title, title);
        }

        update.addConditions(ProjectEntity.id.equal(id));
        update.setReturning(ProjectEntity.FIELDS);

        update.execute();

        var record = update.getReturnedRecord();
        return record != null ? record.into(ProjectDomain.class) : null;
    }

    @Override
    public ProjectDomain changeProjectOwner(String userId, UUID id) {
        var update = dslContext.updateQuery(ProjectEntity.TABLE);

        if (userId != null) {
            update.addValue(ProjectEntity.userId, userId);
        }

        update.addConditions(ProjectEntity.id.equal(id));
        update.setReturning(ProjectEntity.FIELDS);

        update.execute();

        //Если null, то null
        var record = update.getReturnedRecord();
        return record != null ? record.into(ProjectDomain.class) : null;
    }

    @Override
    public ProjectDomain changeProjectWorkspace(UUID workspaceId, UUID id) {
        var update = dslContext.updateQuery(ProjectEntity.TABLE);

        if (workspaceId != null) {
            update.addValue(ProjectEntity.workspaceId, workspaceId);
        }

        update.addConditions(ProjectEntity.id.equal(id));
        update.setReturning(ProjectEntity.FIELDS);

        update.execute();

        //Если null, то null
        var record = update.getReturnedRecord();
        return record != null ? record.into(ProjectDomain.class) : null;
    }

    @Override
    public UUID deleteProject(UUID id) {

        return dslContext.delete(ProjectEntity.TABLE)
                .where(ProjectEntity.id.equal(id))
                .returningResult(ProjectEntity.id)
                .fetchOneInto(UUID.class);
    }
}
