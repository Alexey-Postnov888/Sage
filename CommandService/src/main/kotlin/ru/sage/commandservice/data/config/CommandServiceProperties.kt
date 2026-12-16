package ru.sage.commandservice.data.config

import org.springframework.boot.context.properties.ConfigurationProperties
import java.time.Duration

@ConfigurationProperties(prefix = "sage.command-service")
data class CommandServiceProperties(
    val registry: Registry,
    val dispatch: Dispatch = Dispatch(),
    val execution: Execution = Execution()
) {
    data class Registry(
        val baseUrl: String
    )

    data class Dispatch(
        val connectTimeout: Duration = Duration.ofSeconds(3),
        val readTimeout: Duration = Duration.ofSeconds(10)
    )

    data class Execution(
        val ttl: Duration = Duration.ofHours(1)
    )
}