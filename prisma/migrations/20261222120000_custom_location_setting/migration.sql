-- Save a ZIP-code / "My location" location and the missed-day setting to the account,
-- not only to one browser.
ALTER TABLE `user_preferences`
  ADD COLUMN `customLocationLabel` VARCHAR(120) NULL,
  ADD COLUMN `customLocationLat` DOUBLE NULL,
  ADD COLUMN `customLocationLng` DOUBLE NULL,
  ADD COLUMN `customLocationTzid` VARCHAR(64) NULL,
  ADD COLUMN `missedBehavior` VARCHAR(10) NOT NULL DEFAULT 'punish';
