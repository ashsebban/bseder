-- One plan (guests, menu, shopping) per person for each Shabbos or Yom Tov.
CREATE TABLE `shabbos_plans` (
  `userId` CHAR(36) NOT NULL,
  `endsOn` CHAR(10) NOT NULL,
  `data` JSON NOT NULL,
  `revision` INTEGER NOT NULL DEFAULT 1,
  `updatedAt` DATETIME(3) NOT NULL,

  PRIMARY KEY (`userId`, `endsOn`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `shabbos_plans` ADD CONSTRAINT `shabbos_plans_userId_fkey`
  FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
