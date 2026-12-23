-- Lets the goal library leave out goals that don't apply. Existing accounts stay
-- 'unspecified' and keep seeing every goal until they choose in Settings.
ALTER TABLE `user_preferences`
  ADD COLUMN `gender` VARCHAR(12) NOT NULL DEFAULT 'unspecified';
