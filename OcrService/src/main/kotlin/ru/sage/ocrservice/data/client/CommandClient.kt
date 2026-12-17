package ru.sage.ocrservice.data.client

import org.springframework.stereotype.Component
import org.springframework.web.client.RestClient
import ru.sage.ocrservice.presentation.model.CommandCallbackRequest
import tools.jackson.databind.JsonNode
import java.util.UUID

@Component
class CommandClient(
    private val restClient: RestClient,
) {
    fun sendCommandCallback(
        executionId: UUID,
        status: String,
        result: JsonNode?,
        error: String?
    ): Int {
        return restClient.post()
            .uri("http://command-service:8080/api/v1/executions/$executionId/callback")
            .body(
                CommandCallbackRequest(
                    status = status,
                    result = result,
                    error = error
                )
            )
            .retrieve()
            .toBodilessEntity()
            .statusCode
            .value()
    }
}