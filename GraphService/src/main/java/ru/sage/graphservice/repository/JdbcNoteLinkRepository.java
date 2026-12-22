package ru.sage.graphservice.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import ru.sage.graphservice.entity.NoteLink;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class JdbcNoteLinkRepository implements NoteLinkRepository {

    private static final RowMapper<NoteLink> ROW_MAPPER = (rs, rowNum) -> {
        Timestamp createdAt = rs.getTimestamp("created_at");
        return new NoteLink(
                rs.getObject("id", UUID.class),
                rs.getObject("project_id", UUID.class),
                rs.getObject("source_note_id", UUID.class),
                rs.getObject("target_note_id", UUID.class),
                rs.getString("user_id"),
                rs.getString("label"),
                createdAt != null ? createdAt.toLocalDateTime() : LocalDateTime.now()
        );
    };

    private final JdbcTemplate jdbcTemplate;

    public JdbcNoteLinkRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public List<NoteLink> findByProjectId(UUID projectId) {
        return jdbcTemplate.query(
                """
                SELECT id, project_id, source_note_id, target_note_id, user_id, label, created_at
                FROM note_links
                WHERE project_id = ?
                ORDER BY created_at ASC
                """,
                ROW_MAPPER,
                projectId
        );
    }

    @Override
    public Optional<NoteLink> findByProjectAndEndpoints(
            UUID projectId,
            UUID sourceNoteId,
            UUID targetNoteId
    ) {
        List<NoteLink> rows = jdbcTemplate.query(
                """
                SELECT id, project_id, source_note_id, target_note_id, user_id, label, created_at
                FROM note_links
                WHERE project_id = ? AND source_note_id = ? AND target_note_id = ?
                """,
                ROW_MAPPER,
                projectId,
                sourceNoteId,
                targetNoteId
        );
        return rows.stream().findFirst();
    }

    @Override
    public NoteLink saveOrFindExisting(NoteLink link) {
        jdbcTemplate.update(
                """
                INSERT INTO note_links (id, project_id, source_note_id, target_note_id, user_id, label, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (project_id, source_note_id, target_note_id) DO UPDATE SET label = EXCLUDED.label
                """,
                link.id(),
                link.projectId(),
                link.sourceNoteId(),
                link.targetNoteId(),
                link.userId(),
                link.label(),
                Timestamp.valueOf(link.createdAt())
        );

        return findByProjectAndEndpoints(link.projectId(), link.sourceNoteId(), link.targetNoteId())
                .orElse(link);
    }

    @Override
    public void deleteOutgoingBySourceNote(UUID projectId, UUID sourceNoteId) {
        jdbcTemplate.update(
                "DELETE FROM note_links WHERE project_id = ? AND source_note_id = ?",
                projectId,
                sourceNoteId
        );
    }

    @Override
    public boolean deleteByProjectAndEndpoints(UUID projectId, UUID sourceNoteId, UUID targetNoteId) {
        int affected = jdbcTemplate.update(
                "DELETE FROM note_links WHERE project_id = ? AND source_note_id = ? AND target_note_id = ?",
                projectId,
                sourceNoteId,
                targetNoteId
        );
        return affected > 0;
    }

    @Override
    public int deleteAllForNote(UUID noteId) {
        return jdbcTemplate.update(
                "DELETE FROM note_links WHERE source_note_id = ? OR target_note_id = ?",
                noteId,
                noteId
        );
    }
}