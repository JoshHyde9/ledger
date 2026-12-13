CREATE TYPE "public"."bank_status" AS ENUM('open', 'rec', 'ign');--> statement-breakpoint
CREATE TYPE "public"."tx_type" AS ENUM('inv', 'bill');--> statement-breakpoint
CREATE TABLE "bank_lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"description" text NOT NULL,
	"amount" numeric(12, 2) NOT NULL,
	"status" "bank_status" DEFAULT 'open' NOT NULL,
	"tx_id" integer,
	"made" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"abn" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"bank" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT 'Payment terms: 14 days.' NOT NULL,
	"gst_registered" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"type" "tx_type" NOT NULL,
	"ref" text NOT NULL,
	"party" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"date" date NOT NULL,
	"due" date,
	"amount" numeric(12, 2) NOT NULL,
	"gst" boolean DEFAULT true NOT NULL,
	"paid" boolean DEFAULT false NOT NULL,
	"paid_date" date,
	"lines" jsonb,
	"customer" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "transactions_type_ref_unique" UNIQUE("type","ref")
);
--> statement-breakpoint
ALTER TABLE "bank_lines" ADD CONSTRAINT "bank_lines_tx_id_transactions_id_fk" FOREIGN KEY ("tx_id") REFERENCES "public"."transactions"("id") ON DELETE set null ON UPDATE no action;