-- For "active this week" on the admin page.
ALTER TABLE `users` ADD COLUMN `lastActiveAt` DATETIME(3) NULL;
