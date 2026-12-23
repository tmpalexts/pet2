-- Lotto 3B / 2D: una riga di stato del peluche per profilo (fonte di verità unica per profile_id).
-- La vecchia tabella pet_state NON viene toccata né eliminata (resta storico/backup automatico).
-- Il popolamento intelligente dalle righe user_profiles.state_json e pet_state (profilo attivo)
-- avviene nello step TS transazionale registrato nel runner unico di server/migrations.ts.
CREATE TABLE IF NOT EXISTS `pet_profile_state` (
	`profile_id` text PRIMARY KEY NOT NULL,
	`satiety` real DEFAULT 70 NOT NULL,
	`happiness` real DEFAULT 75 NOT NULL,
	`energy` real DEFAULT 80 NOT NULL,
	`sleeping` integer DEFAULT 0 NOT NULL,
	`meals` integer DEFAULT 0 NOT NULL,
	`cuddles` integer DEFAULT 0 NOT NULL,
	`plays` integer DEFAULT 0 NOT NULL,
	`sleeps` integer DEFAULT 0 NOT NULL,
	`owner_name` text,
	`trait_giocosa` real DEFAULT 50 NOT NULL,
	`trait_coccolona` real DEFAULT 50 NOT NULL,
	`trait_curiosa` real DEFAULT 50 NOT NULL,
	`trait_pigra` real DEFAULT 50 NOT NULL,
	`trait_dispettosa` real DEFAULT 50 NOT NULL,
	`trait_arrabbiata` real DEFAULT 35 NOT NULL,
	`size_scale` real DEFAULT 1 NOT NULL,
	`character` text DEFAULT 'nina' NOT NULL,
	`bunny_name` text DEFAULT 'Cookie' NOT NULL,
	`cat_name` text DEFAULT 'Nina' NOT NULL,
	`dog_name` text DEFAULT 'Buddy' NOT NULL,
	`brain_json` text DEFAULT '{}' NOT NULL,
	`emotion_ring` integer DEFAULT 0 NOT NULL,
	`lifts` integer DEFAULT 0 NOT NULL,
	`taps` integer DEFAULT 0 NOT NULL,
	`bond_json` text DEFAULT '{}' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);