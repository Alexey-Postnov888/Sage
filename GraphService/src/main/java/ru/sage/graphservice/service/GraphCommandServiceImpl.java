package ru.sage.graphservice.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import ru.sage.graphservice.client.CommandClient;
import ru.sage.graphservice.dto.NoteLinkResponse;
import ru.sage.graphservice.dto.PayloadParser;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;

@Service
public class GraphCommandServiceImpl implements GraphCommandService {

    private static final Logger log = LoggerFactory.getLogger(GraphCommandServiceImpl.class);

    private final NoteLinkService noteLinkService;
    private final CommandClient commandClient;
    private final ObjectMapper objectMapper;

    public GraphCommandServiceImpl(
            NoteLinkService noteLinkService,
            CommandClient commandClient,
            ObjectMapper objectMapper
    ) {
        this.noteLinkService = noteLinkService;
        this.commandClient = commandClient;
        this.objectMapper = objectMapper;
    }

    @Override
    public void getProjectLinks(UUID executionId, JsonNode payload) {
        executeWithCallback(executionId, () -> {
            UUID projectId = PayloadParser.requireUuid(payload, "projectId");
            return noteLinkService.getProjectLinks(projectId)
                    .stream()
                    .map(NoteLinkResponse::from)
                    .toList();
        });
    }

    @Override
    public void setNoteLinks(UUID executionId, JsonNode payload) {
        executeWithCallback(executionId, () -> {
            UUID projectId = PayloadParser.requireUuid(payload, "projectId");
            UUID sourceNoteId = PayloadParser.requireUuid(payload, "sourceNoteId");
            List<UUID> targetNoteIds = PayloadParser.optionalUuidList(payload, "targetNoteIds");
            String userId = PayloadParser.requireString(payload, "userId");

            return noteLinkService.replaceOutgoingLinks(projectId, sourceNoteId, targetNoteIds, userId)
                    .stream()
                    .map(NoteLinkResponse::from)
                    .toList();
        });
    }

    @Override
    public void createLink(UUID executionId, JsonNode payload) {
        executeWithCallback(executionId, () -> {
            UUID projectId = PayloadParser.requireUuid(payload, "projectId");
            UUID sourceNoteId = PayloadParser.requireUuid(payload, "sourceNoteId");
            UUID targetNoteId = PayloadParser.requireUuid(payload, "targetNoteId");
            String userId = PayloadParser.requireString(payload, "userId");
            String label = PayloadParser.optionalString(payload, "label");

            return NoteLinkResponse.from(
                    noteLinkService.createLink(projectId, sourceNoteId, targetNoteId, userId, label)
            );
        });
    }

    @Override
    public void deleteLink(UUID executionId, JsonNode payload) {
        executeWithCallback(executionId, () -> {
            UUID projectId = PayloadParser.requireUuid(payload, "projectId");
            UUID sourceNoteId = PayloadParser.requireUuid(payload, "sourceNoteId");
            UUID targetNoteId = PayloadParser.requireUuid(payload, "targetNoteId");

            boolean deleted = noteLinkService.deleteLink(projectId, sourceNoteId, targetNoteId);
            return Map.of("deleted", deleted);
        });
    }

    @Override
    public void cleanupNoteLinks(UUID executionId, JsonNode payload) {
        executeWithCallback(executionId, () -> {
            UUID noteId = PayloadParser.requireUuid(payload, "noteId");
            int deletedCount = noteLinkService.cleanupNoteLinks(noteId);
            return Map.of("deletedCount", deletedCount);
        });
    }

    private void executeWithCallback(UUID executionId, Supplier<Object> action) {
        try {
            Object result = action.get();
            JsonNode jsonResult = objectMapper.valueToTree(result);
            commandClient.sendCommandCallback(
                    executionId,
                    "SUCCESS",
                    Optional.ofNullable(jsonResult),
                    Optional.empty()
            );
        } catch (Exception ex) {
            log.error("Graph command execution {} failed", executionId, ex);
            String message = ex.getMessage() != null ? ex.getMessage() : ex.getClass().getSimpleName();
            try {
                commandClient.sendCommandCallback(
                        executionId,
                        "FAILED",
                        Optional.empty(),
                        Optional.of(message)
                );
            } catch (Exception callbackEx) {
                log.error("Failed to send FAILED callback for execution {}", executionId, callbackEx);
            }
        }
    }
}