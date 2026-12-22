ALTER TABLE `user_preferences`
    ADD COLUMN `customLocation` JSON NULL,
    ADD COLUMN `missedBehavior` VARCHAR(10) NOT NULL DEFAULT 'punish';
