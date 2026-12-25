-- Who has checked each daily quote. A quote with no row here is unreviewed.
CREATE TABLE `quote_tags` (
  `quoteId` VARCHAR(80) NOT NULL,
  `status` VARCHAR(12) NOT NULL,
  `wording` CHAR(16) NOT NULL,
  `confirmedBy` VARCHAR(120) NULL,
  `updatedAt` DATETIME(3) NOT NULL,

  PRIMARY KEY (`quoteId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
