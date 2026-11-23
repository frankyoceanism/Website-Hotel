-- Jalankan sekali kalau database `hotel` sudah dibuat dari dump lama.
-- (Dump baru, hotel.sql, sudah memuat index ini.)
ALTER TABLE `bookings`
  ADD KEY `idx_bookings_room_tanggal` (`id_room`,`tanggal_checkin`,`tanggal_checkout`),
  ADD KEY `idx_bookings_status_expires` (`status`,`expires_at`);
