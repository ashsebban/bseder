CREATE TABLE guest_profiles (
  userId CHAR(36) NOT NULL,
  guestId VARCHAR(64) NOT NULL,
  data JSON NOT NULL,
  PRIMARY KEY (userId, guestId),
  CONSTRAINT guest_profiles_userId_fkey FOREIGN KEY (userId)
    REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
