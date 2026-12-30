-- How much the app is used each day, for the Usage tab in Admin. Totals only: nothing here says who.
CREATE TABLE `usage_counts` (
  `day` CHAR(10) NOT NULL,
  `kind` VARCHAR(10) NOT NULL,
  `name` VARCHAR(60) NOT NULL,
  `calls` INTEGER NOT NULL DEFAULT 0,
  `failed` INTEGER NOT NULL DEFAULT 0,
  `totalMs` BIGINT NOT NULL DEFAULT 0,
  `bytes` BIGINT NOT NULL DEFAULT 0,

  PRIMARY KEY (`day`, `kind`, `name`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
