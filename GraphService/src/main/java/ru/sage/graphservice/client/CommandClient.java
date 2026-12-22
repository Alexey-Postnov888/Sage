package ru.sage.graphservice.client;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClient;
import ru.sage.graphservice.dto.CommandCallbackRequest;
import tools.jackson.databind.JsonNode;

import java.util.Optional;
import java.util.UUID;

@Component
public class CommandClient {

    private static final Logger log = LoggerFactory.getLogger(CommandClient.class);
    private static final int MAX_ATTEMPTS = 5;
    private static final long RETRY_BASE_DELAY_MS = 100L;

    private final RestClient restClient;
    private final String commandServiceUrl;

    public CommandClient(
            RestClient restClient,
            @Value("${sage.command-service.url:http://command-service:8080}") String commandServiceUrl
    ) {
        this.restClient = restClient;
        this.commandServiceUrl = commandServiceUrl.endsWith("/")
                ? commandServiceUrl.substring(0, commandServiceUrl.length() - 1)
                : commandServiceUrl;
    }

    public void sendCommandCallback(
            UUID executionId,
            String status,
            Optional<JsonNode> result,
            Optional<String> error
    ) {
        CommandCallbackRequest body = new CommandCallbackRequest(status, result, error);
        String url = commandServiceUrl + "/api/v1/executions/" + executionId + "/callback";

        for (int attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            try {
                restClient.post()
                        .uri(url)
                        .body(body)
                        .retrieve()
                        .toBodilessEntity();
                return;
            } catch (HttpServerErrorException ex) {
                boolean isDispatchingRace = ex.getResponseBodyAsString().contains("DISPATCHING");
                if (!isDispatchingRace || attempt == MAX_ATTEMPTS) {
                    throw ex;
                }
                log.debug(
                        "Callback for execution {} hit DISPATCHING race (attempt {}/{}), retrying",
                        executionId,
                        attempt,
                        MAX_ATTEMPTS
                );
                try {
                    Thread.sleep(RETRY_BASE_DELAY_MS * attempt);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    throw ex;
                }
            }
        }
    }
}