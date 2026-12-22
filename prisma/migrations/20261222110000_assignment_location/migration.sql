-- Where a session happens (a shul's name and address from the Shuls page).
ALTER TABLE `assignments` ADD COLUMN `location` VARCHAR(300) NULL;
