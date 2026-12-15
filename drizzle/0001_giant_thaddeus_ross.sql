ALTER TABLE "settings" ADD COLUMN "tax_rate" numeric(5, 2) DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "super_rate" numeric(5, 2) DEFAULT 0 NOT NULL;