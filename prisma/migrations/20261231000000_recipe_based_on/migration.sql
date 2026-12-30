-- Which recipe someone's own version started from.
ALTER TABLE `recipes` ADD COLUMN `basedOn` VARCHAR(64) NULL;
