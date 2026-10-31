CREATE TABLE "daily_rollup" (
	"site" text NOT NULL,
	"day" date NOT NULL,
	"name" text NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"visitors" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "daily_rollup_site_day_name_pk" PRIMARY KEY("site","day","name")
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"site" text NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"referrer" text,
	"country" text,
	"device" text,
	"is_bot" boolean DEFAULT false NOT NULL,
	"visitor" text NOT NULL,
	"session" text,
	"props" jsonb
);
--> statement-breakpoint
CREATE TABLE "sites" (
	"key" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"kind" text DEFAULT 'site' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "events_site_ts" ON "events" USING btree ("site","ts" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "events_site_name_ts" ON "events" USING btree ("site","name","ts" DESC NULLS LAST);