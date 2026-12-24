-- One connected Google Calendar account per person. Events are never stored.
CREATE TABLE `google_calendar_links` (
  `userId` CHAR(36) NOT NULL,
  `refreshToken` TEXT NOT NULL,
  `hiddenCalendars` JSON NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  PRIMARY KEY (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `google_calendar_links` ADD CONSTRAINT `google_calendar_links_userId_fkey`
  FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
