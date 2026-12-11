CREATE TABLE `auth_rate_buckets` (
  `bucket_key` CHAR(64) NOT NULL,
  `attempts` INTEGER NOT NULL DEFAULT 0,
  `expires_at` DATETIME(3) NOT NULL,
  INDEX `auth_rate_buckets_expires_at_idx` (`expires_at`),
  PRIMARY KEY (`bucket_key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
