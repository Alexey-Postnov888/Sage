package ru.sage.contentservice.presentation.model;

public record ProjectMemberRequest(
        String userId,
        String role
) {
}
