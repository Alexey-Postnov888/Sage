CREATE TABLE IF NOT EXISTS folders
(
    id uuid NOT NULL DEFAULT uuidv7(),
    user_id character varying COLLATE pg_catalog."default" NOT NULL,
    project_id uuid NOT NULL,
    parent_id uuid,
    title character varying COLLATE pg_catalog."default",
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT folder_pkey PRIMARY KEY (id),
    CONSTRAINT fk_folders_folders FOREIGN KEY (parent_id)
    REFERENCES folders (id) MATCH SIMPLE
                         ON UPDATE NO ACTION
                         ON DELETE CASCADE
    NOT VALID,
    CONSTRAINT fk_folders_projects FOREIGN KEY (project_id)
    REFERENCES projects (id) MATCH SIMPLE
                         ON UPDATE NO ACTION
                         ON DELETE CASCADE
    NOT VALID
    )

    TABLESPACE pg_default;

ALTER TABLE IF EXISTS folders
    OWNER to content_user;

CREATE TRIGGER before_folders_update
    BEFORE UPDATE
    ON folders
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();


CREATE TABLE IF NOT EXISTS notes
(
    id uuid NOT NULL DEFAULT uuidv7(),
    user_id character varying COLLATE pg_catalog."default" NOT NULL,
    project_id uuid NOT NULL,
    folder_id uuid,
    title character varying COLLATE pg_catalog."default",
    text character varying COLLATE pg_catalog."default",
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT notes_pkey PRIMARY KEY (id),
    CONSTRAINT fk_notes_folders FOREIGN KEY (folder_id)
    REFERENCES folders (id) MATCH SIMPLE
                         ON UPDATE NO ACTION
                         ON DELETE CASCADE
    NOT VALID,
    CONSTRAINT fk_notes_projects FOREIGN KEY (project_id)
    REFERENCES projects (id) MATCH SIMPLE
                         ON UPDATE NO ACTION
                         ON DELETE CASCADE
    NOT VALID
    )

    TABLESPACE pg_default;

ALTER TABLE IF EXISTS notes
    OWNER to content_user;

CREATE TRIGGER before_notes_update
    BEFORE UPDATE
    ON notes
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();