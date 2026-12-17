package ru.sage.contentservice.domain.model;

import java.time.LocalDateTime;
import java.util.UUID;

public record FolderDomain(
        UUID id,
        String userId,
        UUID projectId,
        UUID parentId,
        String title,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
