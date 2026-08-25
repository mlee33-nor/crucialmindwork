CREATE TYPE "public"."difficulty" AS ENUM('assisted', 'live', 'unassisted');--> statement-breakpoint
CREATE TYPE "public"."drill_type" AS ENUM('task_sorter', 'contrast_builder', 'story_auditor', 'steelman', 'sarcasm_decoder', 'hold_the_line', 'the_pause', 'pattern_namer');--> statement-breakpoint
CREATE TYPE "public"."journal_type" AS ENUM('story_audit', 'session_note', 'free_note', 'post_conversation');--> statement-breakpoint
CREATE TYPE "public"."safety_event_kind" AS ENUM('abuse_screen_hit', 'abuse_screen_acknowledged', 'crisis_detected', 'persona_ceiling_block', 'manipulation_intent_refused', 'cooldown_enforced');--> statement-breakpoint
CREATE TYPE "public"."session_status" AS ENUM('in_progress', 'completed', 'abandoned', 'ended_by_hard_limit', 'ended_by_safety', 'errored');--> statement-breakpoint
CREATE TYPE "public"."situation_status" AS ENUM('active', 'screened_blocked', 'screened_acknowledged', 'resolved', 'abandoned');--> statement-breakpoint
CREATE TYPE "public"."tier" AS ENUM('free', 'practitioner', 'coach');--> statement-breakpoint
CREATE TABLE "drill_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"drill_type" "drill_type" NOT NULL,
	"prompt_text" text NOT NULL,
	"input" text NOT NULL,
	"score" real,
	"feedback_json" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "evaluations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"rubric_scores_json" jsonb NOT NULL,
	"flagged_moments_json" jsonb NOT NULL,
	"inner_game_metrics_json" jsonb NOT NULL,
	"overall_score" real NOT NULL,
	"headline" text NOT NULL,
	"prescription_json" jsonb NOT NULL,
	"reached_underlying_purpose" boolean DEFAULT false NOT NULL,
	"met_win_condition" boolean DEFAULT false NOT NULL,
	"evaluator_model" text NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "journal_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" "journal_type" NOT NULL,
	"content" text NOT NULL,
	"linked_session_id" uuid,
	"linked_situation_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "personas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"config_json" jsonb NOT NULL,
	"derived_from_situation_id" uuid,
	"is_template" boolean DEFAULT false NOT NULL,
	"slug" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "prep_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"situation_id" uuid NOT NULL,
	"milestones_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"prep_sheet_json" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "progress_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"dimension" text NOT NULL,
	"value" real NOT NULL,
	"source_session_id" uuid,
	"source_drill_attempt_id" uuid,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "safety_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"session_id" uuid,
	"situation_id" uuid,
	"kind" "safety_event_kind" NOT NULL,
	"category" text,
	"confidence" real,
	"detail" text,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"persona_id" uuid NOT NULL,
	"difficulty" "difficulty" NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"transcript_json" jsonb,
	"audio_url" text,
	"audio_expires_at" timestamp with time zone,
	"status" "session_status" DEFAULT 'in_progress' NOT NULL,
	"hostility_at_run" integer,
	"situation_id" uuid
);
--> statement-breakpoint
CREATE TABLE "situations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"profile_json" jsonb NOT NULL,
	"real_conversation_date" date,
	"status" "situation_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"tier" "tier" DEFAULT 'free' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"voice_prefs" jsonb DEFAULT '{"provider":"browser-pipeline","volume":1,"textOnly":false,"allowInterruptions":false}'::jsonb NOT NULL,
	"accessibility_prefs" jsonb DEFAULT '{"reducedMotion":false,"transcriptAlwaysVisible":false,"fontScale":1,"highContrast":false}'::jsonb NOT NULL,
	"cooldown_until" timestamp with time zone,
	"safety_acknowledged_at" timestamp with time zone,
	"deletion_requested_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "workshop_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"workshop_slug" text NOT NULL,
	"lesson_index" integer DEFAULT 0 NOT NULL,
	"completed_at" timestamp with time zone,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "drill_attempts" ADD CONSTRAINT "drill_attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evaluations" ADD CONSTRAINT "evaluations_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_linked_session_id_sessions_id_fk" FOREIGN KEY ("linked_session_id") REFERENCES "public"."sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_linked_situation_id_situations_id_fk" FOREIGN KEY ("linked_situation_id") REFERENCES "public"."situations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personas" ADD CONSTRAINT "personas_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personas" ADD CONSTRAINT "personas_derived_from_situation_id_situations_id_fk" FOREIGN KEY ("derived_from_situation_id") REFERENCES "public"."situations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prep_plans" ADD CONSTRAINT "prep_plans_situation_id_situations_id_fk" FOREIGN KEY ("situation_id") REFERENCES "public"."situations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progress_events" ADD CONSTRAINT "progress_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progress_events" ADD CONSTRAINT "progress_events_source_session_id_sessions_id_fk" FOREIGN KEY ("source_session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progress_events" ADD CONSTRAINT "progress_events_source_drill_attempt_id_drill_attempts_id_fk" FOREIGN KEY ("source_drill_attempt_id") REFERENCES "public"."drill_attempts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "safety_events" ADD CONSTRAINT "safety_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "safety_events" ADD CONSTRAINT "safety_events_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "safety_events" ADD CONSTRAINT "safety_events_situation_id_situations_id_fk" FOREIGN KEY ("situation_id") REFERENCES "public"."situations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_situation_id_situations_id_fk" FOREIGN KEY ("situation_id") REFERENCES "public"."situations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "situations" ADD CONSTRAINT "situations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workshop_progress" ADD CONSTRAINT "workshop_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "drill_attempts_user_created_idx" ON "drill_attempts" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "evaluations_session_key" ON "evaluations" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "journal_user_created_idx" ON "journal_entries" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "personas_user_idx" ON "personas" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "personas_slug_key" ON "personas" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "prep_plans_situation_key" ON "prep_plans" USING btree ("situation_id");--> statement-breakpoint
CREATE INDEX "progress_user_dim_time_idx" ON "progress_events" USING btree ("user_id","dimension","occurred_at");--> statement-breakpoint
CREATE INDEX "safety_events_user_time_idx" ON "safety_events" USING btree ("user_id","occurred_at");--> statement-breakpoint
CREATE INDEX "sessions_user_started_idx" ON "sessions" USING btree ("user_id","started_at");--> statement-breakpoint
CREATE INDEX "sessions_persona_idx" ON "sessions" USING btree ("persona_id");--> statement-breakpoint
CREATE INDEX "sessions_audio_expiry_idx" ON "sessions" USING btree ("audio_expires_at");--> statement-breakpoint
CREATE INDEX "situations_user_idx" ON "situations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "situations_date_idx" ON "situations" USING btree ("real_conversation_date");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_key" ON "users" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "workshop_progress_user_slug_key" ON "workshop_progress" USING btree ("user_id","workshop_slug");