CREATE TABLE IF NOT EXISTS project_members
(
    project_id uuid NOT NULL,
    user_id character varying COLLATE pg_catalog."default" NOT NULL,
    role character varying COLLATE pg_catalog."default" NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT project_members_pkey PRIMARY KEY (user_id, project_id),
    CONSTRAINT fk_project_members_projects FOREIGN KEY (project_id)
    REFERENCES projects (id) MATCH SIMPLE
                         ON UPDATE NO ACTION
                         ON DELETE CASCADE
    NOT VALID
    )

    TABLESPACE pg_default;

ALTER TABLE IF EXISTS project_members
    OWNER to content_user;

CREATE TRIGGER before_project_members_update
    BEFORE UPDATE
    ON project_members
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();


CREATE FUNCTION update_owner_role()
    RETURNS TRIGGER AS $$
BEGIN
UPDATE project_members
    SET role='OWNER'
    WHERE project_id=NEW.id AND user_id=NEW.user_id;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER after_projects_update
    AFTER UPDATE
    ON projects
    FOR EACH ROW
    WHEN (NEW.user_id <> OLD.user_id)
    EXECUTE FUNCTION update_owner_role();