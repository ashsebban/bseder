-- Copying plans into a separate "Beseder" calendar in Google. Off until someone turns it on.
ALTER TABLE `google_calendar_links`
  ADD COLUMN `canAddPlans` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `besederCalendarId` VARCHAR(300) NULL,
  ADD COLUMN `timeZone` VARCHAR(64) NULL;
