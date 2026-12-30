-- Everything saved so far keeps being seen by the people it was shared with.
ALTER TABLE `recipes` ADD COLUMN `seenBy` VARCHAR(10) NOT NULL DEFAULT 'shared';

CREATE TABLE `recipe_stars` (
  `userId` CHAR(36) NOT NULL,
  `recipeId` VARCHAR(64) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `recipe_stars_recipeId_idx`(`recipeId`),
  PRIMARY KEY (`userId`, `recipeId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `cookbooks` (
  `id` CHAR(36) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `name` VARCHAR(40) NOT NULL,
  `cover` VARCHAR(20) NOT NULL,
  `lettering` VARCHAR(20) NOT NULL,
  `seenBy` VARCHAR(10) NOT NULL DEFAULT 'me',
  `recipeIds` JSON NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `cookbooks_userId_idx`(`userId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `recipe_stars` ADD CONSTRAINT `recipe_stars_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `cookbooks` ADD CONSTRAINT `cookbooks_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
