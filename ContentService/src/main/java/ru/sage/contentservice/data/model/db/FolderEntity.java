package ru.sage.contentservice.data.model.db;

import org.jooq.Field;
import org.jooq.Table;
import org.jooq.impl.DSL;

import java.time.LocalDateTime;
import java.util.UUID;

public class FolderEntity{

    public static final Table<?> TABLE = DSL.table("folders");

    public static final Field<UUID> id = DSL.field("id", UUID.class);

    public static final Field<String> userId = DSL.field("user_id", String.class);

    public static final Field<UUID> projectId = DSL.field("project_id", UUID.class);

    public static final Field<UUID> parentId = DSL.field("parent_id", UUID.class);

    public static final Field<String> title = DSL.field("title", String.class);

    public static final Field<LocalDateTime> createdAt = DSL.field("created_at", LocalDateTime.class);

    public static final Field<LocalDateTime> updatedAt = DSL.field("updated_at", LocalDateTime.class);

    public static final Field<?>[] FIELDS = {id, userId, projectId, parentId, title, createdAt, updatedAt};
}
