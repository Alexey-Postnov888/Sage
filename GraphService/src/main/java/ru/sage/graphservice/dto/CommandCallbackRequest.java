package ru.sage.graphservice.dto;

import tools.jackson.databind.JsonNode;

import java.util.Optional;

public record CommandCallbackRequest(
        String status,
        Optional<JsonNode> result,
        Optional<String> error
) {
}