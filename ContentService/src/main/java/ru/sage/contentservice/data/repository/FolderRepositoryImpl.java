package ru.sage.contentservice.data.repository;

import org.jooq.DSLContext;
import org.jooq.Field;
import org.jooq.SelectFieldOrAsterisk;
import org.jooq.impl.DSL;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;
import ru.sage.contentservice.data.model.db.FolderEntity;
import ru.sage.contentservice.data.model.db.NoteEntity;
import ru.sage.contentservice.domain.model.FolderDomain;
import ru.sage.contentservice.domain.repository.FolderRepository;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class FolderRepositoryImpl implements FolderRepository {

    private final DSLContext dslContext;

    @Autowired
    FolderRepositoryImpl(DSLContext dslContext) { this.dslContext = dslContext; }

    @Override
    public List<FolderDomain> getAllFolders(String userId) {
        return dslContext.selectFrom(FolderEntity.TABLE)
                .where(FolderEntity.userId.eq(userId))
                .fetchInto(FolderDomain.class);
    }

    @Override
    public FolderDomain getFolderById(UUID id) {
        return dslContext.selectFrom(FolderEntity.TABLE)
                .where(FolderEntity.id.eq(id))
                .fetchOneInto(FolderDomain.class);
    }

    @Override
    public FolderDomain createFolder(String userId, UUID projectId, UUID parentId, String title) {
        return dslContext.insertInto(FolderEntity.TABLE)
                .set(FolderEntity.userId, userId)
                .set(FolderEntity.projectId, projectId)
                .set(FolderEntity.parentId, parentId)
                .set(FolderEntity.title, title)
                .returningResult(FolderEntity.FIELDS)
                .fetchOneInto(FolderDomain.class);
    }

    @Override
    public FolderDomain updateFolder(UUID projectId, UUID parentId, String title, UUID id) {
        var update = dslContext.updateQuery(FolderEntity.TABLE);

        if (projectId != null) {
            update.addValue(FolderEntity.projectId, projectId);
        }
        if (parentId != null) {
            update.addValue(FolderEntity.parentId, parentId);
        }
        if (title != null) {
            update.addValue(FolderEntity.title, title);
        }

        update.addConditions(FolderEntity.id.equal(id));
        update.setReturning(FolderEntity.FIELDS);

//        update.setReturning(Arrays.stream(
//                FolderEntity.class.getDeclaredFields())
//                .filter(f -> Field.class.isAssignableFrom(f.getType()))
//                .map(f -> {
//                    try {
//                        return (Field<?>) f.get(null);
//                    } catch (IllegalAccessException e) {
//                        throw new RuntimeException(e);
//                    }
//                })
//                .toArray(Field[]::new));

        update.execute();

        //Если null, то null
        var record = update.getReturnedRecord();
        return record != null ? record.into(FolderDomain.class) : null;
    }

    @Override
    public FolderDomain changeFolderOwner(String userId, UUID id) {
        var update = dslContext.updateQuery(FolderEntity.TABLE);

        if (userId != null) {
            update.addValue(FolderEntity.userId, userId);
        }

        update.addConditions(FolderEntity.id.equal(id));
        update.setReturning(FolderEntity.FIELDS);

        update.execute();

        //Если null, то null
        var record = update.getReturnedRecord();
        return record != null ? record.into(FolderDomain.class) : null;
    }

    @Override
    public UUID deleteFolder(UUID id) {
        return dslContext.delete(FolderEntity.TABLE)
                .where(FolderEntity.id.eq(id))
                .returningResult(FolderEntity.id)
                .fetchOneInto(UUID.class);
    }
}
