package ru.sage.commandservice.data.exposed.ulils

import org.jetbrains.exposed.v1.core.Column
import org.jetbrains.exposed.v1.core.Table
import org.jetbrains.exposed.v1.json.jsonb
import tools.jackson.databind.JsonNode
import tools.jackson.databind.json.JsonMapper

private val jsonMapper = JsonMapper.builder().build()

fun Table.jacksonJsonb(name: String): Column<JsonNode> =
    jsonb(
        name = name,
        serialize = jsonMapper::writeValueAsString,
        deserialize = jsonMapper::readTree
    )