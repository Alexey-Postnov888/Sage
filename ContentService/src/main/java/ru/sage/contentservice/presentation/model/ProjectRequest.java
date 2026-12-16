package ru.sage.contentservice.presentation.model;

import java.util.UUID;

public record ProjectRequest(
        UUID workspaceId,
        String userId,
        String title
) {
}
