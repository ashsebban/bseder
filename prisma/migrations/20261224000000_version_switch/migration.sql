-- Remembers the last switch between the men's and women's versions, so it can be undone for 24 hours.
ALTER TABLE `user_preferences`
  ADD COLUMN `versionSwitchedAt` DATETIME(3) NULL,
  ADD COLUMN `versionSwitchedFrom` VARCHAR(12) NULL;
