CREATE TABLE `analyses` (
	`id` text PRIMARY KEY NOT NULL,
	`file_name` text NOT NULL,
	`file_type` text NOT NULL,
	`mode` text NOT NULL,
	`health_score` integer NOT NULL,
	`summary` text NOT NULL,
	`result_json` text NOT NULL,
	`created_at` text NOT NULL
);
