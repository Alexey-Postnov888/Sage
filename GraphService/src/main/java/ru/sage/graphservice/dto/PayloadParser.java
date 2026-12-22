package ru.sage.graphservice.dto;

import ru.sage.graphservice.exception.InvalidCommandPayloadException;
import tools.jackson.databind.JsonNode;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public final class PayloadParser {

    private PayloadParser() {
    }

    public static UUID requireUuid(JsonNode payload, String field) {
        String value = requireString(payload, field);
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException ex) {
            throw new InvalidCommandPayloadException("Invalid UUID in field: " + field, ex);
        }
    }

    public static String requireString(JsonNode payload, String field) {
        if (payload == null || !payload.hasNonNull(field)) {
            throw new InvalidCommandPayloadException("Missing required field: " + field);
        }
        String value = payload.get(field).asString();
        if (value == null || value.isBlank()) {
            throw new InvalidCommandPayloadException("Field must not be blank: " + field);
        }
        return value.trim();
    }

    public static String optionalString(JsonNode payload, String field) {
        if (payload == null || !payload.hasNonNull(field)) {
            return null;
        }
        String value = payload.get(field).asString();
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    public static List<UUID> optionalUuidList(JsonNode payload, String field) {
        if (payload == null || !payload.hasNonNull(field)) {
            return List.of();
        }
        JsonNode arrayNode = payload.get(field);
        if (!arrayNode.isArray()) {
            throw new InvalidCommandPayloadException("Field must be an array: " + field);
        }

        List<UUID> result = new ArrayList<>();
        for (JsonNode item : arrayNode) {
            if (item != null && !item.isNull()) {
                String text = item.asString();
                if (text != null && !text.isBlank()) {
                    try {
                        result.add(UUID.fromString(text.trim()));
                    } catch (IllegalArgumentException ex) {
                        throw new InvalidCommandPayloadException(
                                "Invalid UUID item in field: " + field,
                                ex
                        );
                    }
                }
            }
        }
        return result;
    }
}