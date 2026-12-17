package ru.sage.contentservice.data.model.db;

import org.jooq.Field;
import org.jooq.Table;
import org.jooq.impl.DSL;

import java.time.LocalDateTime;
import java.util.UUID;

public class ProjectMemberEntity {

    public static final Table<?> TABLE = DSL.table("project_members");

    public static final Field<UUID> projectId = DSL.field("project_id", UUID.class);

    public static final Field<String> userId = DSL.field("user_id", String.class);

    public static final Field<String> role = DSL.field("role", String.class);

    public static final Field<LocalDateTime> createdAt = DSL.field("created_at", LocalDateTime.class);

    public static final Field<LocalDateTime> updatedAt = DSL.field("updated_at", LocalDateTime.class);

    public static final Field<?>[] FIELDS = {projectId, userId, role, createdAt, updatedAt};
}
