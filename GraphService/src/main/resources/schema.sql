CREATE TABLE IF NOT EXISTS note_links (
                                          id UUID PRIMARY KEY,
                                          project_id UUID NOT NULL,
                                          source_note_id UUID NOT NULL,
                                          target_note_id UUID NOT NULL,
                                          user_id VARCHAR(255) NOT NULL,
    label VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_note_links_project_source_target UNIQUE (project_id, source_note_id, target_note_id),
    CONSTRAINT chk_note_links_not_self CHECK (source_note_id <> target_note_id)
    );

CREATE INDEX IF NOT EXISTS idx_note_links_project_id ON note_links (project_id);
CREATE INDEX IF NOT EXISTS idx_note_links_source_note_id ON note_links (source_note_id);
CREATE INDEX IF NOT EXISTS idx_note_links_target_note_id ON note_links (target_note_id);