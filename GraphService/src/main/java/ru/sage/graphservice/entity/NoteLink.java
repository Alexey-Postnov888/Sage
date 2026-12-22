package ru.sage.graphservice.entity;

import java.time.LocalDateTime;
import java.util.UUID;

public record NoteLink(
        UUID id,
        UUID projectId,
        UUID sourceNoteId,
        UUID targetNoteId,
        String userId,
        String label,
        LocalDateTime createdAt
) {
}