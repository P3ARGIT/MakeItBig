CREATE TABLE `leads` (
	`id` text PRIMARY KEY NOT NULL,
	`conversation_id` text NOT NULL,
	`service` text NOT NULL,
	`name` text NOT NULL,
	`email` text DEFAULT '' NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`description` text NOT NULL,
	`deadline` text DEFAULT '' NOT NULL,
	`source` text DEFAULT 'direct' NOT NULL,
	`campaign` text DEFAULT '' NOT NULL,
	`stage` text DEFAULT 'new' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `leads_conversation_id_unique` ON `leads` (`conversation_id`);