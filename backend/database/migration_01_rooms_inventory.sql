-- ============================================================================
-- MIGRATION 01: Room Inventory & Multi-Room Booking
-- Reviewable SQL - Backup database before running!
-- Rollback: DROP TABLE booking_rooms; ALTER TABLE rooms DROP COLUMN jumlah_kamar;
-- ============================================================================

-- 1. Add jumlah_kamar to rooms (type-level inventory)
-- Placeholder dev values - OWNER MUST FILL REAL INVENTORY BEFORE DEMO
ALTER TABLE `rooms` ADD COLUMN `jumlah_kamar` INT UNSIGNED NOT NULL DEFAULT 0 AFTER `harga_per_malam`;

-- Set placeholder values (update with real inventory before demo)
UPDATE `rooms` SET `jumlah_kamar` = 10 WHERE `tipe_kamar` = 'Standard';
UPDATE `rooms` SET `jumlah_kamar` = 8 WHERE `tipe_kamar` = 'Deluxe';
UPDATE `rooms` SET `jumlah_kamar` = 5 WHERE `tipe_kamar` = 'Suite';
UPDATE `rooms` SET `jumlah_kamar` = 6 WHERE `tipe_kamar` = 'Premium';
UPDATE `rooms` SET `jumlah_kamar` = 4 WHERE `tipe_kamar` = 'Exclusive';
UPDATE `rooms` SET `jumlah_kamar` = 2 WHERE `tipe_kamar` = 'Presidential';

-- 2. Create booking_rooms detail table
CREATE TABLE `booking_rooms` (
    `id` INT NOT NULL AUTO_INCREMENT,
    `id_booking` INT NOT NULL,
    `id_room` INT NOT NULL,
    `tipe_kamar` VARCHAR(50) NOT NULL,
    `qty` TINYINT UNSIGNED NOT NULL DEFAULT 1,
    `price_per_night` DECIMAL(12,2) NOT NULL,
    `capacity_snapshot` TINYINT UNSIGNED NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_booking_rooms_booking` (`id_booking`),
    KEY `idx_booking_rooms_room` (`id_room`),
    CONSTRAINT `fk_booking_rooms_booking` FOREIGN KEY (`id_booking`) REFERENCES `bookings` (`id_booking`) ON DELETE CASCADE,
    CONSTRAINT `fk_booking_rooms_room` FOREIGN KEY (`id_room`) REFERENCES `rooms` (`id_room`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 3. Migrate existing bookings to booking_rooms (single room → 1 detail row qty=1)
INSERT INTO `booking_rooms` (`id_booking`, `id_room`, `tipe_kamar`, `qty`, `price_per_night`, `capacity_snapshot`)
SELECT
    b.`id_booking`,
    b.`id_room`,
    r.`tipe_kamar`,
    1,
    r.`harga_per_malam`,
    r.`kapasitas`
FROM `bookings` b
JOIN `rooms` r ON b.`id_room` = r.`id_room`
WHERE b.`id_room` IS NOT NULL;

-- 4. Add timestamp columns to bookings for payment verification flow
ALTER TABLE `bookings`
    ADD COLUMN `confirmed_at` TIMESTAMP NULL DEFAULT NULL AFTER `status`,
    ADD COLUMN `verified_at` TIMESTAMP NULL DEFAULT NULL AFTER `confirmed_at`;

-- 5. Normalize status values (Title-Case consistent)
-- Current: 'Menunggu' (default), 'lunas', 'batal' (seeds) → Target: 'Menunggu Pembayaran', 'Lunas', 'Batal'
UPDATE `bookings` SET `status` = 'Menunggu Pembayaran' WHERE `status` = 'Menunggu';
UPDATE `bookings` SET `status` = 'Lunas' WHERE `status` = 'lunas';
UPDATE `bookings` SET `status` = 'Batal' WHERE `status` = 'batal';

-- Note: 'Menunggu Verifikasi' and 'Kedaluwarsa' will be used by new logic
-- No existing rows have these yet

-- 6. Ensure status default is 'Menunggu Pembayaran'
ALTER TABLE `bookings` ALTER COLUMN `status` SET DEFAULT 'Menunggu Pembayaran';

-- ============================================================================
-- VERIFICATION QUERIES (run after migration)
-- ============================================================================
-- SELECT * FROM rooms;
-- SELECT * FROM booking_rooms;
-- SELECT id_booking, status, confirmed_at, verified_at FROM bookings;
-- ============================================================================