package ru.sage.graphservice.service;

import tools.jackson.databind.JsonNode;

import java.util.UUID;

public interface GraphCommandService {

    void getProjectLinks(UUID executionId, JsonNode payload);

    void setNoteLinks(UUID executionId, JsonNode payload);

    void createLink(UUID executionId, JsonNode payload);

    void deleteLink(UUID executionId, JsonNode payload);

    void cleanupNoteLinks(UUID executionId, JsonNode payload);
}