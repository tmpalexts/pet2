ALTER TABLE pet_state ADD COLUMN owner_name TEXT;
--> statement-breakpoint
ALTER TABLE pet_state ADD COLUMN trait_giocosa REAL NOT NULL DEFAULT 50;
--> statement-breakpoint
ALTER TABLE pet_state ADD COLUMN trait_coccolona REAL NOT NULL DEFAULT 50;
--> statement-breakpoint
ALTER TABLE pet_state ADD COLUMN trait_curiosa REAL NOT NULL DEFAULT 50;
--> statement-breakpoint
ALTER TABLE pet_state ADD COLUMN trait_pigra REAL NOT NULL DEFAULT 50;
--> statement-breakpoint
ALTER TABLE pet_state ADD COLUMN lifts INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE pet_state ADD COLUMN taps INTEGER NOT NULL DEFAULT 0;
