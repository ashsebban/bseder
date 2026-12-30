-- People: the guests' private details stay in guest_profiles, which now also holds tags and which family someone is in.
CREATE TABLE families (
  userId CHAR(36) NOT NULL,
  familyId VARCHAR(64) NOT NULL,
  name VARCHAR(120) NOT NULL,
  size INT NOT NULL,
  PRIMARY KEY (userId, familyId),
  CONSTRAINT families_userId_fkey FOREIGN KEY (userId)
    REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
