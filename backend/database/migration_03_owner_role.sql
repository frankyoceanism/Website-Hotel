-- Migration 03: Add Owner Role
-- Description: Add 'owner' role to users table enum, preserving existing accounts
-- Backup: Run this before: mysqldump -u root hotel > backup_before_migration_03.sql
-- Rollback: ALTER TABLE users MODIFY COLUMN role ENUM('admin','customer') DEFAULT 'customer';

USE hotel;

-- 1. Add 'owner' to the role enum (MariaDB doesn't support ALTER ENUM directly, use MODIFY COLUMN)
ALTER TABLE users MODIFY COLUMN role ENUM('admin','customer','owner') DEFAULT 'customer';

-- First Owner setup is manual and must target one trusted, existing account:
-- UPDATE users SET role = 'owner' WHERE id_user = <trusted_user_id> AND role = 'admin';
-- No public registration or dashboard/API endpoint can create another Owner.

-- 2. Verification query (run manually after migration)
-- SELECT id_user, username, email, role FROM users ORDER BY id_user;
