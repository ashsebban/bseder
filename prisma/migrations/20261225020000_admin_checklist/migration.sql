-- Ticks for the built-in admin to-dos (src/features/admin/content/todos.ts) and the ones admins add.
CREATE TABLE `admin_checklist` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(300) NULL,
  `doneAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
