package ru.sage.contentservice.domain.model;

import java.time.LocalDateTime;
import java.util.UUID;

public record ProjectMemberDomain(
        UUID projectId,
        String userId,
        String role,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
