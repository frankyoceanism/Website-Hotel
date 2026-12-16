-- Add review moderation without changing or deleting existing review data.
-- Existing reviews default to visible; admins can hide them after migration.
ALTER TABLE `reviews`
  ADD COLUMN IF NOT EXISTS `visible` TINYINT(1) NOT NULL DEFAULT 1 AFTER `komentar`;

-- Admin replies appear on public cards only when the review itself is visible.
ALTER TABLE `reviews`
  ADD COLUMN IF NOT EXISTS `admin_reply` TEXT NULL AFTER `visible`;
