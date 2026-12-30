-- Which cookbooks by others someone put in their kitchen. cookbookId isn't tied to the cookbooks table, because Beseder's own aren't in it.
CREATE TABLE `cookbook_adds` (
  `userId` CHAR(36) NOT NULL,
  `cookbookId` VARCHAR(64) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `cookbook_adds_cookbookId_idx`(`cookbookId`),
  PRIMARY KEY (`userId`, `cookbookId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `cookbook_adds` ADD CONSTRAINT `cookbook_adds_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
