-- Each password change or reset increments this. Logins remember the value they were
-- issued with and stop working once it changes. Existing logins count as version 0.
ALTER TABLE `users` ADD COLUMN `passwordVersion` INTEGER NOT NULL DEFAULT 0;
