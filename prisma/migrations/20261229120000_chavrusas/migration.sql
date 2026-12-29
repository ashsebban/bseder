-- Two people learning together, and each time they meet.
CREATE TABLE `chavrusas` (
  `id` CHAR(36) NOT NULL,
  `ownerId` CHAR(36) NOT NULL,
  `ownerZone` VARCHAR(64) NOT NULL,
  `partnerId` CHAR(36) NULL,
  `partnerZone` VARCHAR(64) NULL,
  `partnerName` VARCHAR(60) NOT NULL,
  `subject` VARCHAR(80) NOT NULL,
  `unit` VARCHAR(20) NOT NULL,
  `perSession` INTEGER NOT NULL,
  `total` INTEGER NULL,
  `already` INTEGER NOT NULL DEFAULT 0,
  `slots` JSON NOT NULL,
  `minutes` INTEGER NOT NULL,
  `timeZone` VARCHAR(64) NOT NULL,
  `startsOn` CHAR(10) NOT NULL,
  `plannedUntil` CHAR(10) NULL,
  `status` VARCHAR(10) NOT NULL DEFAULT 'active',
  `finishedOn` CHAR(10) NULL,
  `siyumOn` CHAR(10) NULL,
  `siyumTime` CHAR(5) NULL,
  `inviteHash` CHAR(64) NULL,
  `inviteUntil` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `chavrusas_inviteHash_key`(`inviteHash`),
  INDEX `chavrusas_ownerId_idx`(`ownerId`),
  INDEX `chavrusas_partnerId_idx`(`partnerId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `chavrusa_sessions` (
  `id` CHAR(36) NOT NULL,
  `chavrusaId` CHAR(36) NOT NULL,
  `slot` VARCHAR(16) NOT NULL,
  `date` CHAR(10) NOT NULL,
  `time` CHAR(5) NOT NULL,
  `minutes` INTEGER NOT NULL,
  `status` VARCHAR(10) NOT NULL DEFAULT 'planned',
  `amount` INTEGER NULL,
  `askDate` CHAR(10) NULL,
  `askTime` CHAR(5) NULL,
  `askBy` CHAR(36) NULL,

  UNIQUE INDEX `chavrusa_sessions_chavrusaId_slot_key`(`chavrusaId`, `slot`),
  INDEX `chavrusa_sessions_chavrusaId_date_idx`(`chavrusaId`, `date`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `chavrusas` ADD CONSTRAINT `chavrusas_ownerId_fkey`
  FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `chavrusas` ADD CONSTRAINT `chavrusas_partnerId_fkey`
  FOREIGN KEY (`partnerId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `chavrusa_sessions` ADD CONSTRAINT `chavrusa_sessions_chavrusaId_fkey`
  FOREIGN KEY (`chavrusaId`) REFERENCES `chavrusas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
