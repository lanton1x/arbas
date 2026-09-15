ALTER TABLE "security_events" RENAME COLUMN "user_id" TO "entity_id";--> statement-breakpoint
ALTER TABLE "security_events" DROP CONSTRAINT "security_events_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "security_events" ADD COLUMN "entity_type" text NOT NULL;