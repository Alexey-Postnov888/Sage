package ru.sage.contentservice.data.repository;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;
import org.jooq.DSLContext;
import ru.sage.contentservice.data.model.db.FolderEntity;
import ru.sage.contentservice.data.model.db.NoteEntity;
import ru.sage.contentservice.domain.model.FolderDomain;
import ru.sage.contentservice.domain.model.NoteDomain;
import ru.sage.contentservice.domain.repository.NoteRepository;

import java.util.List;
import java.util.UUID;

@Repository
public class NoteRepositoryImpl implements NoteRepository {

    private final DSLContext dslContext;

    @Autowired
    NoteRepositoryImpl(DSLContext dslContext) { this.dslContext = dslContext; }

    @Override
    public List<NoteDomain> getAllNotes(String userId) {
        return dslContext.select().from(NoteEntity.TABLE)
                .where(NoteEntity.userId.eq(userId))
                .fetchInto(NoteDomain.class);
    }

    @Override
    public NoteDomain getNoteById(UUID id) {

        return dslContext.select().from(NoteEntity.TABLE)
                .where(NoteEntity.id.equal(id))
                .fetchOneInto(NoteDomain.class);
    }

    @Override
    public NoteDomain createNote(String userId, UUID projectId, UUID folderId, String title, String text) {
        return dslContext.insertInto(NoteEntity.TABLE)
                .set(NoteEntity.userId, userId)
                .set(NoteEntity.projectId, projectId)
                .set(NoteEntity.folderId, folderId)
                .set(NoteEntity.title, title)
                .set(NoteEntity.text, text)
                .returningResult(NoteEntity.FIELDS)
                .fetchOneInto(NoteDomain.class);
    }

    @Override
    public NoteDomain updateNote(UUID projectId, UUID folderId, String title, String text, UUID id) {

        var update = dslContext.updateQuery(NoteEntity.TABLE);

        if (projectId != null) {
            update.addValue(NoteEntity.projectId, projectId);
        }
        if (folderId != null) {
            update.addValue(NoteEntity.folderId, folderId);
        }
        if (title != null) {
            update.addValue(NoteEntity.title, title);
        }
        if (text != null) {
            update.addValue(NoteEntity.text, text);
        }

        update.addConditions(NoteEntity.id.equal(id));
        update.setReturning(NoteEntity.FIELDS);

        update.execute();

        var record = update.getReturnedRecord();
        return record != null ? record.into(NoteDomain.class) : null;
    }

    @Override
    public NoteDomain changeNoteOwner(String userId, UUID id) {
        var update = dslContext.updateQuery(NoteEntity.TABLE);

        if (userId != null) {
            update.addValue(NoteEntity.userId, userId);
        }

        update.addConditions(NoteEntity.id.equal(id));
        update.setReturning(NoteEntity.FIELDS);

        update.execute();

        //Если null, то null
        var record = update.getReturnedRecord();
        return record != null ? record.into(NoteDomain.class) : null;
    }

    @Override
    public UUID deleteNote(UUID id) {
        return dslContext.delete(NoteEntity.TABLE)
                .where(NoteEntity.id.equal(id))
                .returningResult(NoteEntity.id)
                .fetchOneInto(UUID.class);
    }
}
