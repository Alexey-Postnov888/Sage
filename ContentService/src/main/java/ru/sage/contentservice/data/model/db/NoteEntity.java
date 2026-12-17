package ru.sage.contentservice.data.model.db;


import org.jooq.Field;
import org.jooq.Table;
import org.jooq.impl.DSL;

import java.time.LocalDateTime;
import java.util.UUID;

public class NoteEntity {

    public static final Table<?> TABLE = DSL.table("notes");

    public static final Field<UUID> id = DSL.field("id", UUID.class);

    public static final Field<String> userId = DSL.field("user_id", String.class);

    public static final Field<UUID> projectId = DSL.field("project_id", UUID.class);

    public static final Field<UUID> folderId = DSL.field("folder_id", UUID.class);

    public static final Field<String> title = DSL.field("title", String.class);

    public static final Field<String> text = DSL.field("text", String.class);

    public static final Field<LocalDateTime> createdAt = DSL.field("created_at", LocalDateTime.class);

    public static final Field<LocalDateTime> updatedAt = DSL.field("updated_at", LocalDateTime.class);

    public static final Field<?>[] FIELDS = {id, userId, projectId, folderId, title, text, createdAt, updatedAt};
}
