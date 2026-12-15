package ru.sage.contentservice.presentation.model;

import java.time.LocalDateTime;
import java.util.UUID;

public record FolderResponse(
        UUID id,
        String userId,
        UUID projectId,
        UUID parentId,
        String title,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
