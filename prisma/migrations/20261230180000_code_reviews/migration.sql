-- Scores other AIs gave the code, for Reviews in Admin.
CREATE TABLE `code_reviews` (
  `id` CHAR(36) NOT NULL,
  `reviewer` VARCHAR(80) NOT NULL,
  `commit` VARCHAR(40) NULL,
  `promptVersion` INTEGER NULL,
  `overall` DOUBLE NOT NULL,
  `summary` TEXT NOT NULL,
  `details` JSON NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  INDEX `code_reviews_createdAt_idx`(`createdAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- The first review was in the code until now. Its overall score is the reviewer's own.
INSERT INTO `code_reviews` (`id`, `reviewer`, `overall`, `summary`, `details`, `createdAt`) VALUES
  ('20261224-0000-4000-8000-000000000001', 'Outside AI review', 6.8, '', '{"limits": "It read an older version of the code, from December 21, and didn’t run the tests. Its reviewer called the scores provisional.", "filesRead": null, "scores": [{"area": "deployment", "score": 5, "why": "Since then: code goes live by itself, a failed build is stopped, and GitHub won’t let a change in until its tests pass.", "evidence": []}, {"area": "security", "score": 6, "why": "Since then: sign-in limits are per person, password resets sign out other devices, logins check the account every time, and security headers are on.", "evidence": []}, {"area": "data", "score": 6, "why": "Since then: when two devices disagree, you pick which copy to keep. Deleting an account now erases everything.", "evidence": []}, {"area": "maintainability", "score": 6.5, "why": "", "evidence": []}, {"area": "testing", "score": 7, "why": "Since then: new tests cover account deletion, switching versions, Shabbos plans and Google Calendar.", "evidence": []}, {"area": "architecture", "score": 7.5, "why": "", "evidence": []}, {"area": "organization", "score": 8, "why": "", "evidence": []}, {"area": "technology", "score": 8.5, "why": "", "evidence": []}], "problems": []}', '2026-12-24 17:00:00.000');
