-- For cookbooks anyone can find in Browse. Everything saved so far stays unpublished.
ALTER TABLE `cookbooks`
  ADD COLUMN `about` VARCHAR(200) NOT NULL DEFAULT '',
  ADD COLUMN `byline` VARCHAR(40) NULL,
  ADD COLUMN `publishedAt` DATETIME(3) NULL,
  ADD COLUMN `hiddenAt` DATETIME(3) NULL;

CREATE INDEX `cookbooks_publishedAt_idx` ON `cookbooks`(`publishedAt`);
