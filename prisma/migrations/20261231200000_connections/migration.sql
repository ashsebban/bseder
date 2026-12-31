-- Two people who said yes to each other. The smaller id is always first, so there is one row for a pair.
CREATE TABLE `connections` (
  `aId` CHAR(36) NOT NULL,
  `bId` CHAR(36) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `connections_bId_idx`(`bId`),
  PRIMARY KEY (`aId`, `bId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE `connections` ADD CONSTRAINT `connections_aId_fkey` FOREIGN KEY (`aId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `connections` ADD CONSTRAINT `connections_bId_fkey` FOREIGN KEY (`bId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- An invite to connect, made from someone's card. After they join, what was offered waits here for their yes or no.
CREATE TABLE `person_invites` (
  `id` CHAR(36) NOT NULL,
  `ownerId` CHAR(36) NOT NULL,
  `personId` VARCHAR(64) NOT NULL,
  `tokenHash` CHAR(64) NULL,
  `takerId` CHAR(36) NULL,
  `offer` JSON NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `person_invites_tokenHash_key`(`tokenHash`),
  UNIQUE INDEX `person_invites_ownerId_personId_key`(`ownerId`, `personId`),
  INDEX `person_invites_takerId_idx`(`takerId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE `person_invites` ADD CONSTRAINT `person_invites_ownerId_fkey` FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `person_invites` ADD CONSTRAINT `person_invites_takerId_fkey` FOREIGN KEY (`takerId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
