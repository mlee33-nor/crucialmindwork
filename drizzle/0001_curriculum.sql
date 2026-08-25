CREATE TYPE "public"."step_state" AS ENUM('done', 'skipped');--> statement-breakpoint
CREATE TABLE "curriculum_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"step_key" text NOT NULL,
	"state" "step_state" NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "curriculum_steps" ADD CONSTRAINT "curriculum_steps_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "curriculum_steps_user_key" ON "curriculum_steps" USING btree ("user_id","step_key");