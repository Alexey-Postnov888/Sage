package ru.sage.ocrservice.plugin

import org.springframework.stereotype.Service
import ru.sage.ocrservice.domain.usecase.GetRecognitionUseCase
import ru.sage.pluginregistry.annotation.PluginCapability
import ru.sage.pluginregistry.annotation.PluginDefinition

@Service
@PluginDefinition(
    id = "ocr-plugin",
    name = "OCR Plugin",
    version = "1.0.0",
    description = "Provides OCR for files"
)
class OcrPlugin(
    private val getRecognitionUseCase: GetRecognitionUseCase
) {
    @PluginCapability(
        id = "ocr.create",
        description = "Creates OCR for file",
    )
    fun createOcr() {}
}