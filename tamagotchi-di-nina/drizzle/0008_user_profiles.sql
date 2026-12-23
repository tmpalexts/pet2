CREATE TABLE IF NOT EXISTS `user_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`state_json` text DEFAULT '{}' NOT NULL,
	`brain_json` text DEFAULT '{}' NOT NULL,
	`chat_json` text DEFAULT '[]' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `profile_kv` (
	`k` text PRIMARY KEY NOT NULL,
	`v` text NOT NULL
);
