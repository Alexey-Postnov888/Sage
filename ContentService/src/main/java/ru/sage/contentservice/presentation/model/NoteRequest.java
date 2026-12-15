package ru.sage.contentservice.presentation.model;

import java.util.UUID;

public record NoteRequest(
        UUID projectId,
        UUID folderId,
        String title,
        String text) { }
