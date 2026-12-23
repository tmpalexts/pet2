ALTER TABLE pet_state ADD COLUMN cat_name TEXT NOT NULL DEFAULT 'Nina';
--> statement-breakpoint
ALTER TABLE pet_state ADD COLUMN dog_name TEXT NOT NULL DEFAULT 'Buddy';
--> statement-breakpoint
ALTER TABLE pet_state ADD COLUMN brain_json TEXT NOT NULL DEFAULT '{}';
