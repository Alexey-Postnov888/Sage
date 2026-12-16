package ru.sage.contentservice.data.clent;

import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;

import java.util.Optional;
import java.util.UUID;

@Component
public class CommandClient {

    private final RestClient restClient;

    public CommandClient(RestClient restClient) {
        this.restClient = restClient;
    }

    public Integer sendCommandCallback(
            UUID executionId,
            String status,
            Optional<JsonNode> result,
            Optional<String> error
    ) {
        return restClient.post()
                .uri("http://command-service:8080/api/v1/executions/" + executionId + "/callback")
                .body(
                        new CommandCallbackRequest(
                                status, result, error
                        )
                )
                .retrieve()
                .toBodilessEntity()
                .getStatusCode()
                .value();
    }
}
