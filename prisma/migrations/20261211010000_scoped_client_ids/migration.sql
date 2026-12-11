-- Preserve all existing primary keys and foreign keys. Client IDs are scoped to an owner.
ALTER TABLE `goals` ADD COLUMN `clientId` VARCHAR(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL;
ALTER TABLE `assignments` ADD COLUMN `clientId` VARCHAR(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL;
ALTER TABLE `goal_milestones` ADD COLUMN `clientId` VARCHAR(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL;
UPDATE `goals` SET `clientId` = `id` WHERE `clientId` IS NULL;
UPDATE `assignments` SET `clientId` = `id` WHERE `clientId` IS NULL;
UPDATE `goal_milestones` SET `clientId` = `id` WHERE `clientId` IS NULL;
CREATE UNIQUE INDEX `goals_userId_clientId_key` ON `goals`(`userId`, `clientId`);
CREATE UNIQUE INDEX `assignments_userId_clientId_key` ON `assignments`(`userId`, `clientId`);
CREATE UNIQUE INDEX `goal_milestones_goalId_clientId_key` ON `goal_milestones`(`goalId`, `clientId`);
