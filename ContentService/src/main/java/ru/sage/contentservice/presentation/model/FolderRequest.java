package ru.sage.contentservice.presentation.model;

import java.util.UUID;

public record FolderRequest(
        UUID projectId,
        UUID parentId,
        String userId,
        String title
) {
}
