package ru.sage.graphservice.plugin;

import org.springframework.stereotype.Service;
import ru.sage.pluginregistry.annotation.PluginCapability;
import ru.sage.pluginregistry.annotation.PluginDefinition;

@Service
@PluginDefinition(
        id = "graph-plugin",
        name = "Graph Plugin",
        version = "0.1.0",
        description = "Manage links between notes and build Obsidian-style knowledge graphs"
)
public class GraphPlugin {

    @PluginCapability(
            id = "graph.links.get",
            description = "Get all manual note links in a project"
    )
    public void getProjectLinks() {
        // Executed asynchronously via CommandController
    }

    @PluginCapability(
            id = "graph.links.set",
            description = "Replace outgoing links for a note"
    )
    public void setNoteLinks() {
        // Executed asynchronously via CommandController
    }

    @PluginCapability(
            id = "graph.link.create",
            description = "Create a link between two notes"
    )
    public void createLink() {
        // Executed asynchronously via CommandController
    }

    @PluginCapability(
            id = "graph.link.delete",
            description = "Delete a link between two notes"
    )
    public void deleteLink() {
        // Executed asynchronously via CommandController
    }

    @PluginCapability(
            id = "graph.note.cleanup",
            description = "Delete all links connected to a removed note"
    )
    public void cleanupNoteLinks() {
        // Executed asynchronously via CommandController
    }
}