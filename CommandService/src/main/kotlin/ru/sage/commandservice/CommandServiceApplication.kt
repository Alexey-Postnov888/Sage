package ru.sage.commandservice

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.boot.runApplication
import ru.sage.commandservice.data.config.CommandServiceProperties

@SpringBootApplication
@EnableConfigurationProperties(CommandServiceProperties::class)
class CommandServiceApplication

fun main(args: Array<String>) {
    runApplication<CommandServiceApplication>(*args)
}
