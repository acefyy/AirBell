ALTER TABLE "members" ADD COLUMN "morningDigest" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "lastDigest" text;