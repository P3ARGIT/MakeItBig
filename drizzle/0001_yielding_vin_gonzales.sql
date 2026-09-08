CREATE TABLE `meetings` (
	`id` text PRIMARY KEY NOT NULL,
	`conversation_id` text NOT NULL,
	`starts_at` integer NOT NULL,
	`duration` integer DEFAULT 30 NOT NULL,
	`timezone` text NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`status` text DEFAULT 'requested' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `meetings_conversation_id_unique` ON `meetings` (`conversation_id`);--> statement-breakpoint
CREATE INDEX `idx_meetings_start_status` ON `meetings` (`starts_at`,`status`);--> statement-breakpoint
CREATE TABLE `project_briefs` (
	`conversation_id` text PRIMARY KEY NOT NULL,
	`step` integer DEFAULT 0 NOT NULL,
	`service` text DEFAULT '' NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`finish` text DEFAULT '' NOT NULL,
	`files_ready` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON UPDATE no action ON DELETE cascade
);
