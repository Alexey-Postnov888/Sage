package ru.sage.ocrservice.presentation

import org.springframework.core.task.TaskExecutor
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import ru.sage.ocrservice.data.client.CommandClient
import ru.sage.ocrservice.domain.usecase.GetRecognitionUseCase
import ru.sage.ocrservice.presentation.model.CommandRequest
import tools.jackson.databind.ObjectMapper
import java.util.UUID

@RestController
@RequestMapping("/api/v1/commands")
class CommandController(
    private val getRecognitionUseCase: GetRecognitionUseCase,
    private val commandExecutor: TaskExecutor,
    private val commandClient: CommandClient,
    private val mapper: ObjectMapper
) {
    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    fun handleCommand(
        @RequestBody request: CommandRequest
    ) {
        when (request.capabilityId) {
            "ocr.create" -> {
                commandExecutor.execute {
                    try {
                        val recognition = getRecognitionUseCase.execute(
                            noteId = UUID.fromString(request.payload.get("noteId").asString()),
                            fileId = UUID.fromString(request.payload.get("fileId").asString()),
                            bucketName = request.payload.get("bucketName").asString(),
                            objectKey = request.payload.get("objectKey").asString()
                        )

                        if (recognition != null) {
                            commandClient.sendCommandCallback(
                                executionId = request.executionId,
                                status = "SUCCESS",
                                result = mapper.valueToTree(recognition),
                                error = null
                            )
                        } else {
                            commandClient.sendCommandCallback(
                                executionId = request.executionId,
                                status = "FAILED",
                                result = null,
                                error = "Recognition not created"
                            )
                        }
                    } catch (e: Exception) {
                        commandClient.sendCommandCallback(
                            executionId = request.executionId,
                            status = "FAILED",
                            result = null,
                            error = e.message ?: "Recognition failed"
                        )
                    }
                }
            }

            else -> throw IllegalArgumentException(
                "Invalid command: ${request.capabilityId}"
            )
        }
    }
}