package ru.sage.registryservice.domain.usecase

import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.springframework.stereotype.Service
import ru.sage.registryservice.domain.model.Plugin
import ru.sage.registryservice.domain.repository.PluginRepository

interface GetPluginsUseCase {
    operator fun invoke(): List<Plugin>
}

@Service
class GetPluginsUseCaseImpl(
    private val pluginRepository: PluginRepository
) : GetPluginsUseCase {
    override fun invoke(): List<Plugin> = transaction {
        pluginRepository.findAll()
    }
}