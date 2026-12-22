package ru.sage.graphservice.dto;

import tools.jackson.databind.JsonNode;

import java.util.UUID;

public record CommandRequest(
        UUID executionId,
        String capabilityId,
        JsonNode payload
) {
}