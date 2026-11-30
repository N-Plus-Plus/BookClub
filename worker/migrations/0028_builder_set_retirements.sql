CREATE TABLE builder_set_retirements (
 builder_id TEXT PRIMARY KEY REFERENCES builder_sets(id) ON DELETE CASCADE,
 session_id TEXT REFERENCES sessions(id) ON DELETE SET NULL,
 deleted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX builder_retirements_by_session ON builder_set_retirements(session_id);

DROP TRIGGER publication_builder_guard;
CREATE TRIGGER publication_builder_guard BEFORE INSERT ON sessions WHEN NEW.builder_id IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM builder_sets b WHERE b.id=NEW.builder_id
   AND b.owner_member_id=NEW.published_by AND b.revision=NEW.builder_revision AND b.created_at=NEW.planned_at
   AND NOT EXISTS(SELECT 1 FROM builder_set_retirements r WHERE r.builder_id=b.id))
 BEGIN SELECT RAISE(ABORT,'BUILDER_CONFLICT'); END;

DROP TRIGGER publication_builder_remove;
CREATE TRIGGER publication_builder_retire AFTER INSERT ON sessions WHEN NEW.builder_id IS NOT NULL BEGIN
 INSERT INTO builder_set_retirements(builder_id,session_id) VALUES(NEW.builder_id,NEW.id);
END;

CREATE TRIGGER retired_builder_update_guard BEFORE UPDATE ON builder_sets
 WHEN EXISTS(SELECT 1 FROM builder_set_retirements WHERE builder_id=OLD.id)
 BEGIN SELECT RAISE(ABORT,'BUILDER_CONFLICT'); END;
