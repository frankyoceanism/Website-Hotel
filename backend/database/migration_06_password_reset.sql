-- Migration 06: Password Reset Tokens (Forgot Password — simulasi email)
-- Description: Create password_reset_tokens table for secure password reset.
--   Only the SHA-256 hash of the reset token is stored, never the raw token.
-- Backup (run BEFORE this migration, outside the repo because it contains
--   password hashes/emails):
--   mysqldump -u root hotel > backup_before_migration_06.sql
-- Rollback: DROP TABLE password_reset_tokens;

USE hotel;

-- 1. Create the reset token table (idempotent)
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id_token INT AUTO_INCREMENT PRIMARY KEY,
  id_user INT NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_prt_token_hash (token_hash),
  INDEX idx_prt_user (id_user),
  CONSTRAINT fk_prt_user
    FOREIGN KEY (id_user) REFERENCES users(id_user) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Verification query (run manually after migration)
-- SHOW CREATE TABLE password_reset_tokens;
