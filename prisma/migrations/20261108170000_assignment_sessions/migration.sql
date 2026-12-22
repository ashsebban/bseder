-- Keep the goal foreign key indexed while allowing multiple daily sessions.
CREATE INDEX `assignments_goalId_date_idx` ON `assignments`(`goalId`, `date`);
DROP INDEX `assignments_goalId_date_key` ON `assignments`;
ALTER TABLE `assignments`
  ADD COLUMN `clientId` VARCHAR(191) NULL,
  ADD COLUMN `sessionGroupId` VARCHAR(191) NULL,
  ADD COLUMN `location` TEXT NULL,
  ADD COLUMN `completedAfterWindow` BOOLEAN NOT NULL DEFAULT false;
