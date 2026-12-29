-- People who use someone else's Shabbos plan instead of their own, and the invites that let them in.
CREATE TABLE `shabbos_shares` (
  `memberId` CHAR(36) NOT NULL,
  `ownerId` CHAR(36) NOT NULL,
  `joinedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  INDEX `shabbos_shares_ownerId_idx`(`ownerId`),
  PRIMARY KEY (`memberId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `shabbos_invites` (
  `ownerId` CHAR(36) NOT NULL,
  `tokenHash` CHAR(64) NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `shabbos_invites_tokenHash_key`(`tokenHash`),
  PRIMARY KEY (`ownerId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `shabbos_shares` ADD CONSTRAINT `shabbos_shares_memberId_fkey`
  FOREIGN KEY (`memberId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `shabbos_shares` ADD CONSTRAINT `shabbos_shares_ownerId_fkey`
  FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `shabbos_invites` ADD CONSTRAINT `shabbos_invites_ownerId_fkey`
  FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
