package ru.sage.contentservice.data.repository;

import org.jooq.DSLContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;
import ru.sage.contentservice.data.model.db.FolderEntity;
import ru.sage.contentservice.data.model.db.ProjectEntity;
import ru.sage.contentservice.data.model.db.WorkspaceEntity;
import ru.sage.contentservice.domain.model.ProjectDomain;
import ru.sage.contentservice.domain.model.WorkspaceDomain;
import ru.sage.contentservice.domain.repository.WorkspaceRepository;

import java.util.List;
import java.util.UUID;

@Repository
public class WorkspaceRepositoryImpl implements WorkspaceRepository {

    private final DSLContext dslContext;

    @Autowired
    WorkspaceRepositoryImpl(DSLContext dslContext) { this.dslContext = dslContext; }

    @Override
    public List<WorkspaceDomain> getAllWorkspaces(String userId) {
        return dslContext.select().from(WorkspaceEntity.TABLE)
                .where(WorkspaceEntity.userId.eq(userId))
                .fetchInto(WorkspaceDomain.class);
    }

    @Override
    public WorkspaceDomain getWorkspaceById(UUID id) {
        return dslContext.select().from(WorkspaceEntity.TABLE)
                .where(WorkspaceEntity.id.equal(id))
                .fetchOneInto(WorkspaceDomain.class);
    }

    @Override
    public WorkspaceDomain createWorkspace(String userId, String title) {
        return dslContext.insertInto(WorkspaceEntity.TABLE)
                .set(WorkspaceEntity.userId, userId)
                .set(WorkspaceEntity.title, title)
                .returningResult(WorkspaceEntity.FIELDS)
                .fetchOneInto(WorkspaceDomain.class);
    }

    @Override
    public WorkspaceDomain updateWorkspace(String title, UUID id) {
        var update = dslContext.updateQuery(WorkspaceEntity.TABLE);

        if (title != null) {
            update.addValue(WorkspaceEntity.title, title);
        }

        update.addConditions(WorkspaceEntity.id.equal(id));
        update.setReturning(WorkspaceEntity.FIELDS);

        update.execute();

        var record = update.getReturnedRecord();
        return record != null ? record.into(WorkspaceDomain.class) : null;
    }

    @Override
    public WorkspaceDomain changeWorkspaceOwner(String userId, UUID id) {
        var update = dslContext.updateQuery(WorkspaceEntity.TABLE);

        if (userId != null) {
            update.addValue(WorkspaceEntity.userId, userId);
        }

        update.addConditions(WorkspaceEntity.id.equal(id));
        update.setReturning(WorkspaceEntity.FIELDS);

        update.execute();

        //Если null, то null
        var record = update.getReturnedRecord();
        return record != null ? record.into(WorkspaceDomain.class) : null;
    }

    @Override
    public UUID deleteWorkspace(UUID id) {
        return dslContext.delete(WorkspaceEntity.TABLE)
                .where(WorkspaceEntity.id.equal(id))
                .returningResult(WorkspaceEntity.id)
                .fetchOneInto(UUID.class);
    }
}
