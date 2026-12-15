package ru.sage.registryservice.domain.usecase

import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.springframework.stereotype.Service
import ru.sage.registryservice.domain.exception.CustomExceptions
import ru.sage.registryservice.domain.model.PluginInstance
import ru.sage.registryservice.domain.model.PluginInstanceStatus
import ru.sage.registryservice.domain.repository.PluginInstanceRepository

interface GetPluginInstancesByCapabilityUseCase {
    operator fun invoke(
        capabilityId: String,
        status: PluginInstanceStatus?
    ): List<PluginInstance>
}

@Service
class GetPluginInstancesByCapabilityUseCaseImpl(
    private val pluginInstanceRepository: PluginInstanceRepository
) : GetPluginInstancesByCapabilityUseCase {

    override fun invoke(
        capabilityId: String,
        status: PluginInstanceStatus?
    ): List<PluginInstance> = transaction {
        pluginInstanceRepository.findByCapabilityId(capabilityId, status)
            ?: throw CustomExceptions.PluginCapabilityNotFoundException(
                "Plugin capability '$capabilityId' not found"
            )
    }
}