-- A goal with a number target can be split into several sessions on one day.
-- Add the plain index first, so the goal foreign key always has an index to use.
CREATE INDEX `assignments_goalId_date_idx` ON `assignments`(`goalId`, `date`);
DROP INDEX `assignments_goalId_date_key` ON `assignments`;
