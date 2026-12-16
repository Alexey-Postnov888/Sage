package ru.sage.commandservice.data.config

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.web.client.RestClient

@Configuration
class RestClientConfiguration(
    private val properties: CommandServiceProperties
) {
    @Bean
    fun registryRestClient(): RestClient =
        RestClient.builder()
            .baseUrl(properties.registry.baseUrl)
            .build()

    @Bean
    fun pluginRestClient(): RestClient =
        RestClient.builder()
            .build()
}