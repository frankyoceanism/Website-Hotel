-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Waktu pembuatan: 05 Des 2026 pada 11.12
-- Versi server: 10.4.32-MariaDB
-- Versi PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `hotel`
--

-- --------------------------------------------------------

--
-- Struktur dari tabel `addons`
--

CREATE TABLE `addons` (
  `id_addon` int(11) NOT NULL,
  `nama_addon` varchar(100) NOT NULL,
  `harga` int(11) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'Tersedia'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `addons`
--

INSERT INTO `addons` (`id_addon`, `nama_addon`, `harga`, `status`) VALUES
(1, 'Spa & Wellness', 250000, 'Tersedia'),
(2, 'Cultural Experience', 725000, 'Tersedia'),
(3, 'Airport Transfer', 200000, 'Tersedia'),
(4, 'Culinary Journey', 460000, 'Tersedia');

-- --------------------------------------------------------

--
-- Struktur dari tabel `bookings`
--

CREATE TABLE `bookings` (
  `id_booking` int(11) NOT NULL,
  `id_user` int(11) NOT NULL,
  `id_room` int(11) NOT NULL,
  `tanggal_checkin` date NOT NULL,
  `tanggal_checkout` date NOT NULL,
  `total_harga` int(11) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'Menunggu',
  `jumlah_tamu` int(11) NOT NULL DEFAULT 1,
  `bank` varchar(20) DEFAULT NULL,
  `va_number` varchar(25) DEFAULT NULL,
  `expires_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `confirmed_at` datetime DEFAULT NULL,
  `verified_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `bookings`
--

INSERT INTO `bookings` (`id_booking`, `id_user`, `id_room`, `tanggal_checkin`, `tanggal_checkout`, `total_harga`, `status`, `jumlah_tamu`, `bank`, `va_number`, `expires_at`, `created_at`, `confirmed_at`, `verified_at`) VALUES
(39, 107, 9, '2026-12-01', '2026-12-02', 3125000, 'Batal', 3, 'BNI', '8077 7816 5540 6988', '2026-11-23 09:16:33', '2026-12-01 05:37:14', NULL, NULL),
(40, 107, 7, '2026-12-08', '2026-12-10', 1900000, 'Lunas', 2, 'MANDIRI', '8077 3391 9048 5780', '2026-11-23 09:29:30', '2026-12-01 05:37:14', NULL, '2026-12-01 05:37:14'),
(41, 108, 10, '2026-12-30', '2027-01-02', 11425000, 'Batal', 6, 'MANDIRI', '8077 4023 6052 3705', '2026-11-24 16:33:56', '2026-12-01 05:37:14', NULL, NULL),
(42, 109, 7, '2026-12-01', '2026-12-03', 5460000, 'Lunas', 2, 'MANDIRI', '8077 0944 0487 9702', '2026-11-25 03:23:27', '2026-12-01 05:37:14', NULL, '2026-12-01 05:37:14'),
(43, 107, 5, '2026-12-15', '2026-12-16', 600000, 'Lunas', 2, 'BNI', '8077 5869 8304 1642', '2026-11-25 04:00:31', '2026-12-01 05:37:14', NULL, '2026-12-01 05:37:14'),
(44, 109, 8, '2026-12-09', '2026-12-12', 3050000, 'Lunas', 1, 'BNI', '8077 8405 2903 0416', '2026-11-25 04:02:50', '2026-12-01 05:37:14', NULL, '2026-12-01 05:37:14'),
(45, 110, 10, '2026-12-31', '2027-01-02', 8635000, 'Lunas', 2, 'BCA', '8077 9904 9881 5135', '2026-11-26 03:54:31', '2026-12-01 05:37:14', NULL, '2026-12-01 05:37:14'),
(46, 107, 9, '2026-12-01', '2026-12-02', 2475000, 'Lunas', 2, 'MANDIRI', '8077 4359 6593 5529', '2026-11-30 04:20:13', '2026-12-01 05:37:14', NULL, '2026-12-01 05:37:14'),
(47, 107, 7, '2026-12-16', '2026-12-17', 2750000, 'Lunas', 2, 'BNI', '8077 7024 9054 9958', '2026-11-30 04:24:32', '2026-12-01 05:37:14', NULL, '2026-12-01 05:37:14'),
(48, 107, 6, '2026-12-15', '2026-12-18', 2375000, 'Lunas', 2, 'BCA', '8077 3940 4254 1415', '2026-11-30 04:25:36', '2026-12-01 05:37:14', NULL, '2026-12-01 05:37:14');

-- --------------------------------------------------------

--
-- Struktur dari tabel `booking_addons`
--

CREATE TABLE `booking_addons` (
  `id_booking` int(11) NOT NULL,
  `id_addon` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `booking_addons`
--

INSERT INTO `booking_addons` (`id_booking`, `id_addon`) VALUES
(39, 2),
(39, 3),
(41, 2),
(41, 3),
(42, 4),
(43, 1),
(44, 3),
(45, 1),
(45, 2),
(45, 3),
(45, 4),
(46, 2),
(47, 1),
(48, 2);

-- --------------------------------------------------------

--
-- Struktur dari tabel `booking_rooms`
--

CREATE TABLE `booking_rooms` (
  `id` int(11) NOT NULL,
  `id_booking` int(11) NOT NULL,
  `id_room` int(11) NOT NULL,
  `tipe_kamar` varchar(50) NOT NULL,
  `qty` tinyint(3) unsigned NOT NULL DEFAULT 1,
  `price_per_night` decimal(12,2) NOT NULL,
  `capacity_snapshot` tinyint(3) unsigned NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `reviews`
--

CREATE TABLE `reviews` (
  `id_review` int(11) NOT NULL,
  `id_booking` int(11) NOT NULL,
  `id_user` int(11) NOT NULL,
  `service_rating` tinyint(4) NOT NULL CHECK (`service_rating` between 1 and 5),
  `cleanliness_rating` tinyint(4) NOT NULL CHECK (`cleanliness_rating` between 1 and 5),
  `dining_rating` tinyint(4) DEFAULT NULL CHECK (`dining_rating` between 1 and 5),
  `amenities_rating` tinyint(4) NOT NULL CHECK (`amenities_rating` between 1 and 5),
  `value_rating` tinyint(4) NOT NULL CHECK (`value_rating` between 1 and 5),
  `komentar` text NOT NULL,
  `visible` tinyint(1) NOT NULL DEFAULT 1,
  `admin_reply` text DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `reviews`
--

INSERT INTO `reviews` (`id_review`, `id_booking`, `id_user`, `service_rating`, `cleanliness_rating`, `dining_rating`, `amenities_rating`, `value_rating`, `komentar`, `visible`, `created_at`, `updated_at`) VALUES
(3, 46, 107, 5, 5, 5, 5, 5, 'cool', 1, '2026-12-04 20:05:05', '2026-12-04 20:05:05'),
(4, 42, 109, 5, 5, 4, 4, 5, 'absolutely nice and best in surabaya! although when i visited the hotel, i asked for some toilet paper, but they said it wouldn\'t be available until tomorrow—no big deal, though (i asked at 10:59 PM). the food is incredible, but they didnt have mcdonalds burger and in n out which is little bit dissapointed as a californian, but no problem! worth the money.', 1, '2026-12-05 12:41:05', '2026-12-05 14:20:49');

-- --------------------------------------------------------

--
-- Struktur dari tabel `rooms`
--

CREATE TABLE `rooms` (
  `id_room` int(11) NOT NULL,
  `tipe_kamar` varchar(50) NOT NULL,
  `harga_per_malam` int(11) NOT NULL,
  `jumlah_kamar` int(11) NOT NULL DEFAULT 0,
  `status` varchar(20) NOT NULL DEFAULT 'Tersedia',
  `kapasitas` int(11) NOT NULL DEFAULT 2
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `rooms`
--

INSERT INTO `rooms` (`id_room`, `tipe_kamar`, `harga_per_malam`, `jumlah_kamar`, `status`, `kapasitas`) VALUES
(5, 'Standard', 350000, 10, 'Tersedia', 2),
(6, 'Deluxe', 550000, 8, 'Tersedia', 2),
(7, 'Suite', 2500000, 5, 'Tersedia', 5),
(8, 'Premium', 950000, 6, 'Tersedia', 3),
(9, 'Exclusive', 1750000, 4, 'Tersedia', 4),
(10, 'Presidential', 3500000, 2, 'Tersedia', 6);

-- --------------------------------------------------------

--
-- Struktur dari tabel `users`
--

CREATE TABLE `users` (
  `id_user` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','customer','owner') DEFAULT 'customer',
  `email` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `users`
--

INSERT INTO `users` (`id_user`, `username`, `password`, `role`, `email`) VALUES
(101, 'admin123', 'scrypt:32768:8:1$BPVeFcIJTWfIYuXL$ebe061bb81b9813d3a906bc7f0e44c6d3a9252b3ca202495e8a3b5e1dbb35eca74b0af59e393339e3e833162f7bb9c749ed2db9f4426f7cd60b2a8bf52883f5a', 'admin', NULL),
(104, 'pembeli', 'scrypt:32768:8:1$2DnM1CkaX0OGneBJ$fa1deae633478cc48b14d3e7f7adb923c6fd2e78c4ca42f0c35f907a5992ee8a1f9bbeee8af5fdb6c57a7dc5b3f1fb636613c5e0d09e918f07f497bab923681d', 'customer', NULL),
(105, 'samlekom', 'scrypt:32768:8:1$XuujSsDpUPW34IKA$eeba23c71272455bd2b579c7e9d693163baca57ceef2d2258572326f751e5d913e5f6840cc6eb339b4e20584b274606d93205120375dab3085e6df426b215ed2', 'customer', NULL),
(106, 'asd', 'scrypt:32768:8:1$Vi0gnt0MuVb77y1e$360e412da7737ad81926ea1f2657471b611c6668b4f6b3edc83dfa2aef37f49e3a9f221e4c44e2e091dbc324f25c1dd0389ae2ab4acf5d24cfd7addb490ee611', 'customer', 'hahaha@gmail.com'),
(107, 'FrankOcean', 'scrypt:32768:8:1$i1gwT7jF2SSqSU0B$910c3735cc62940fa840d3e61174c43998fb8fe09863c9166d44bc6d567de8fa515036a6a59069798affbfdf737bce8b28030a1f5c45aeae632116840dd47701', 'customer', 'lonnybreaux@gmail.com'),
(108, 'LebronJames', 'scrypt:32768:8:1$XY8LcJ475AyHh3OT$7148bea54f17932f22aeceb9d43607d1dc5e76061c144c9bef528710a92021ce3949bba84aa6544e72d2ed77b8d6827807b82f3a723cb64433a8bf626e0fd72f', 'customer', 'cavaliers@gmail.com'),
(109, 'vanosat', 'scrypt:32768:8:1$5NBQqTWSdp8wAS2D$9c3ff15f9d34bec2289075eb7e31505f6b999c5e95055ea77a0733dea163fb10b6d183150c7d41ade18b9bc3b93c6cb9c424fd85923ee62c0eb12ecf28b068c0', 'customer', 'vnosatt@gmail.com'),
(110, 'afdayo', 'scrypt:32768:8:1$CkDDRfFsqPpY08kW$0e995d8627b57a9ee5d4f5d19d270aad52e62d457b7fdc8c2e937c3bbc0e84baf0b68af22831b5ffea72959bcf59b1f1b59454f9bd52c60ab24b04241b4de218', 'customer', 'fadaf@gmail.com'),
(114, 'MarvinGaye', 'scrypt:32768:8:1$NgkcxIMXkV1bQheV$d0491bad31e350538f59549f4d47737e11159666fcb2e383f4655f5ea5c8009e751c6adccc75c01e21f92126e6a3e97163d26ce8d8cf8354ff8d2fcf179bc826', 'customer', 'marvingaye@gmail.com');

--
-- Indexes for dumped tables
--

--
-- Indeks untuk tabel `addons`
--
ALTER TABLE `addons`
  ADD PRIMARY KEY (`id_addon`);

--
-- Indeks untuk tabel `bookings`
--
ALTER TABLE `bookings`
  ADD PRIMARY KEY (`id_booking`),
  ADD KEY `id_user` (`id_user`),
  ADD KEY `id_room` (`id_room`),
  ADD KEY `idx_bookings_room_tanggal` (`id_room`,`tanggal_checkin`,`tanggal_checkout`),
  ADD KEY `idx_bookings_status_expires` (`status`,`expires_at`);

--
-- Indeks untuk tabel `booking_addons`
--
ALTER TABLE `booking_addons`
  ADD PRIMARY KEY (`id_booking`,`id_addon`),
  ADD KEY `id_addon` (`id_addon`);

--
-- Indeks untuk tabel `booking_rooms`
--
ALTER TABLE `booking_rooms`
  ADD PRIMARY KEY (`id`),
  ADD KEY `id_booking` (`id_booking`),
  ADD KEY `id_room` (`id_room`);

--
-- AUTO_INCREMENT untuk tabel `booking_rooms`
--
ALTER TABLE `booking_rooms`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- Ketidakleluasaan untuk tabel `booking_rooms`
--
ALTER TABLE `booking_rooms`
  ADD CONSTRAINT `booking_rooms_ibfk_1` FOREIGN KEY (`id_booking`) REFERENCES `bookings` (`id_booking`) ON DELETE CASCADE,
  ADD CONSTRAINT `booking_rooms_ibfk_2` FOREIGN KEY (`id_room`) REFERENCES `rooms` (`id_room`) ON DELETE RESTRICT;

--
-- Indeks untuk tabel `reviews`
--
ALTER TABLE `reviews`
  ADD PRIMARY KEY (`id_review`),
  ADD UNIQUE KEY `id_booking` (`id_booking`),
  ADD KEY `idx_reviews_user` (`id_user`),
  ADD KEY `idx_reviews_created` (`created_at`);

--
-- Indeks untuk tabel `rooms`
--
ALTER TABLE `rooms`
  ADD PRIMARY KEY (`id_room`);

--
-- Indeks untuk tabel `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id_user`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `email` (`email`);

CREATE TABLE `password_reset_tokens` (
  `id_token` int(11) NOT NULL AUTO_INCREMENT,
  `id_user` int(11) NOT NULL,
  `token_hash` char(64) NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_token`),
  KEY `idx_prt_token_hash` (`token_hash`),
  KEY `idx_prt_user` (`id_user`),
  CONSTRAINT `fk_prt_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- AUTO_INCREMENT untuk tabel yang dibuang
--

--
-- AUTO_INCREMENT untuk tabel `addons`
--
ALTER TABLE `addons`
  MODIFY `id_addon` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT untuk tabel `bookings`
--
ALTER TABLE `bookings`
  MODIFY `id_booking` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=54;

--
-- AUTO_INCREMENT untuk tabel `reviews`
--
ALTER TABLE `reviews`
  MODIFY `id_review` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT untuk tabel `rooms`
--
ALTER TABLE `rooms`
  MODIFY `id_room` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT untuk tabel `users`
--
ALTER TABLE `users`
  MODIFY `id_user` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=115;

--
-- Ketidakleluasaan untuk tabel pelimpahan (Dumped Tables)
--

--
-- Ketidakleluasaan untuk tabel `bookings`
--
ALTER TABLE `bookings`
  ADD CONSTRAINT `bookings_ibfk_1` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`),
  ADD CONSTRAINT `bookings_ibfk_2` FOREIGN KEY (`id_room`) REFERENCES `rooms` (`id_room`);

--
-- Ketidakleluasaan untuk tabel `booking_rooms`
--
ALTER TABLE `booking_rooms`
  ADD CONSTRAINT `booking_rooms_ibfk_1` FOREIGN KEY (`id_booking`) REFERENCES `bookings` (`id_booking`) ON DELETE CASCADE,
  ADD CONSTRAINT `booking_rooms_ibfk_2` FOREIGN KEY (`id_room`) REFERENCES `rooms` (`id_room`) ON DELETE RESTRICT;

--
-- Ketidakleluasaan untuk tabel `booking_addons`
--
ALTER TABLE `booking_addons`
  ADD CONSTRAINT `booking_addons_ibfk_1` FOREIGN KEY (`id_booking`) REFERENCES `bookings` (`id_booking`),
  ADD CONSTRAINT `booking_addons_ibfk_2` FOREIGN KEY (`id_addon`) REFERENCES `addons` (`id_addon`);

--
-- Ketidakleluasaan untuk tabel `reviews`
--
ALTER TABLE `reviews`
  ADD CONSTRAINT `reviews_ibfk_1` FOREIGN KEY (`id_booking`) REFERENCES `bookings` (`id_booking`) ON DELETE CASCADE,
  ADD CONSTRAINT `reviews_ibfk_2` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
