ALTER TABLE "bookings" ADD COLUMN "reminder_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "telegram_chat_id" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "telegram_link_code" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "telegram_link_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_telegram_chat_id_unique" UNIQUE("telegram_chat_id");--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_telegram_link_code_unique" UNIQUE("telegram_link_code");