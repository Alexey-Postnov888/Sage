package ru.sage.contentservice.domain.model;

import java.time.LocalDateTime;
import java.util.UUID;

public record FileDomain(
        UUID id,
        String userId,
        UUID noteId,
        String fid,
        String filename,
        String bucket,
        String key,
        String extension,
        String mimeType,
        Long size,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
