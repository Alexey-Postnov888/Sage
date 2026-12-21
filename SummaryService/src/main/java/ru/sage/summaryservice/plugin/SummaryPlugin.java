package ru.sage.summaryservice.plugin;

import org.springframework.stereotype.Service;
import ru.sage.pluginregistry.annotation.PluginCapability;
import ru.sage.pluginregistry.annotation.PluginDefinition;
import ru.sage.summaryservice.service.Summarizer;

@Service
@PluginDefinition(
        id = "summary-plugin",
        name = "Summary Plugin",
        version = "0.0.1",
        description = "Summary Information with AI"
)
public class SummaryPlugin {
    private  final Summarizer summarizer;

    public SummaryPlugin(Summarizer summarizer){
        this.summarizer = summarizer;
    }

    @PluginCapability(
            id = "summary.create",
            description = "Create summary"
    )
    public void createSummary() {
        // Command implementation
    }
}
