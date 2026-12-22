package ru.sage.graphservice.dto;

import ru.sage.graphservice.entity.NoteLink;

import java.time.LocalDateTime;
import java.util.UUID;

public record NoteLinkResponse(
        UUID id,
        UUID projectId,
        UUID sourceNoteId,
        UUID targetNoteId,
        String userId,
        String label,
        LocalDateTime createdAt
) {
    public static NoteLinkResponse from(NoteLink link) {
        return new NoteLinkResponse(
                link.id(),
                link.projectId(),
                link.sourceNoteId(),
                link.targetNoteId(),
                link.userId(),
                link.label(),
                link.createdAt()
        );
    }
}