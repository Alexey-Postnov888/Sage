package ru.sage.registryservice.presentation.controller

import org.springframework.web.bind.annotation.*
import ru.sage.registryservice.domain.model.PluginInstanceStatus
import ru.sage.registryservice.domain.usecase.GetPluginInstancesByCapabilityUseCase
import ru.sage.registryservice.presentation.mapper.toPresentation
import ru.sage.registryservice.presentation.model.PluginInstanceResponse

@RestController
@RequestMapping("/api/v1/capabilities")
class PluginCapabilitiesController(
    private val getPluginInstancesByCapabilityUseCase: GetPluginInstancesByCapabilityUseCase
) {

    @GetMapping("/{capabilityId}/instances")
    fun getPluginInstances(
        @PathVariable capabilityId: String,
        @RequestParam(required = false) status: PluginInstanceStatus?
    ): List<PluginInstanceResponse> =
        getPluginInstancesByCapabilityUseCase(
            capabilityId = capabilityId,
            status = status
        ).map { it.toPresentation() }
}