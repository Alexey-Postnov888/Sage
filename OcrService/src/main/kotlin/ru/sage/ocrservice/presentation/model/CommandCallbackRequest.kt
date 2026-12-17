package ru.sage.ocrservice.presentation.model

import tools.jackson.databind.JsonNode

data class CommandCallbackRequest(
    val status: String,
    val result: JsonNode?,
    val error: String?
)
