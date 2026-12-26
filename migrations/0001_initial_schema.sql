-- 本地开发、集成测试及全新 D1 的初始化结构。
-- Worker 首次请求会幂等执行等价 DDL；已有生产数据库不需要手工执行。
CREATE TABLE IF NOT EXISTS `settings` (
  `key` text PRIMARY KEY NOT NULL,
  `value` text NOT NULL
);

CREATE TABLE IF NOT EXISTS `players` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text NOT NULL,
  `groups` text NOT NULL,
  `created_at` integer DEFAULT (unixepoch()) NOT NULL
);

CREATE INDEX IF NOT EXISTS `name_idx` ON `players` (`name`);

CREATE TABLE IF NOT EXISTS `matches` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `date` text NOT NULL,
  `group` text NOT NULL,
  `p1_id` integer NOT NULL,
  `p2_id` integer NOT NULL,
  `s1` integer NOT NULL,
  `s2` integer NOT NULL,
  `created_at` integer DEFAULT (unixepoch()) NOT NULL,
  FOREIGN KEY (`p1_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action,
  FOREIGN KEY (`p2_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE INDEX IF NOT EXISTS `group_idx` ON `matches` (`group`);
CREATE INDEX IF NOT EXISTS `date_idx` ON `matches` (`date`);
CREATE INDEX IF NOT EXISTS `p1_idx` ON `matches` (`p1_id`);
CREATE INDEX IF NOT EXISTS `p2_idx` ON `matches` (`p2_id`);
