CREATE TYPE "public"."tax_asset_method" AS ENUM('prime_cost', 'diminishing_value');--> statement-breakpoint
CREATE TYPE "public"."tax_review_status" AS ENUM('in_progress', 'ready', 'finalised');--> statement-breakpoint
CREATE TABLE "tax_assets" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"tx_id" integer,
	"purchase_date" date NOT NULL,
	"cost" numeric(12, 2) NOT NULL,
	"business_use_percent" numeric(5, 2) DEFAULT 100 NOT NULL,
	"depreciation_method" "tax_asset_method" DEFAULT 'prime_cost' NOT NULL,
	"effective_life" numeric(5, 2),
	"disposed_at" date,
	"disposal_proceeds" numeric(12, 2),
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tax_year_checklist" (
	"id" serial PRIMARY KEY NOT NULL,
	"review_id" integer NOT NULL,
	"key" text NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"completed" boolean DEFAULT false NOT NULL,
	"completed_at" timestamp,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tax_year_checklist_review_key_unique" UNIQUE("review_id","key")
);
--> statement-breakpoint
CREATE TABLE "tax_year_reviews" (
	"id" serial PRIMARY KEY NOT NULL,
	"financial_year" integer NOT NULL,
	"status" "tax_review_status" DEFAULT 'in_progress' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"finalised_at" timestamp,
	CONSTRAINT "tax_year_reviews_financial_year_unique" UNIQUE("financial_year")
);
--> statement-breakpoint
CREATE TABLE "tax_year_snapshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"review_id" integer NOT NULL,
	"calculation_version" integer DEFAULT 1 NOT NULL,
	"data" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tax_year_snapshots_review_id_unique" UNIQUE("review_id")
);
--> statement-breakpoint
ALTER TABLE "tax_assets" ADD CONSTRAINT "tax_assets_tx_id_transactions_id_fk" FOREIGN KEY ("tx_id") REFERENCES "public"."transactions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tax_year_checklist" ADD CONSTRAINT "tax_year_checklist_review_id_tax_year_reviews_id_fk" FOREIGN KEY ("review_id") REFERENCES "public"."tax_year_reviews"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tax_year_snapshots" ADD CONSTRAINT "tax_year_snapshots_review_id_tax_year_reviews_id_fk" FOREIGN KEY ("review_id") REFERENCES "public"."tax_year_reviews"("id") ON DELETE restrict ON UPDATE no action;