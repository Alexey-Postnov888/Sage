package ru.sage.contentservice.presentation.model;

import java.time.LocalDateTime;
import java.util.UUID;

public record ProjectMemberResponse(
        UUID projectId,
        String userId,
        String role,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
