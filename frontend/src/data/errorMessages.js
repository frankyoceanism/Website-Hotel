// Penjelasan Bahasa Indonesia untuk pesan error dari backend (Bahasa Inggris).
// Pesan Inggrisnya tetap ditampilkan persis seperti dari server; fungsi ini
// hanya menyediakan baris keterangan tambahan dalam Bahasa Indonesia yang natural.
const ERROR_ID = {
  "Please sign in first.": "Masuk dulu ya biar bisa lanjut.",
  "Invalid username or password.": "Username atau password nggak cocok. Coba cek lagi.",
  "Username is already taken.": "Username udah dipakai orang lain. Pilih yang lain.",
  "Email is already registered.": "Email udah terdaftar. Coba masuk pakai akun yang sama.",
  "Username or email is already registered.": "Username atau email udah kepakai. Pakai yang lain atau masuk ke akunmu.",
  "Too many attempts. Please try again in a few minutes.": "Sudah terlalu banyak percobaan. Tunggu sebentar ya.",
  "Please choose a room.": "Pilih kamar dulu sebelum lanjut.",
  "Please choose a valid bank.": "Pilih bank yang tersedia buat bayar.",
  "Invalid experiences.": "Pilihan pengalaman nggak valid. Cek lagi ya.",
  "One of the experiences does not exist.": "Salah satu pengalaman yang dipilih nggak ditemukan.",
  "One of the experiences is no longer available.": "Salah satu pengalaman udah nggak tersedia. Pilih yang lain.",
  "This room is no longer available for the selected dates.": "Kamar buat tanggal itu udah nggak ada. Coba tanggal atau kamar lain.",
  "Booking not found.": "Booking nggak ketemu. Mungkin udah dihapus atau nomor referensinya salah.",
  "This booking was cancelled or has expired.": "Booking ini udah dibatalkan atau masa bayarnya habis.",
  "This booking has expired.": "Masa bayar booking ini habis. Buat booking baru aja.",
  "This booking is already cancelled.": "Booking ini udah dibatalkan sebelumnya.",
  "Paid bookings can only be cancelled by an admin.": "Booking yang udah dibayar cuma bisa dibatalin admin. Hubungi hotel ya.",
  "Comment is required.": "Komentar ulasan wajib diisi.",
  "Booking must be paid to leave a review.": "Bisa kasih ulasan setelah bayar booking selesai.",
  "Checkout must be in the past to leave a review.": "Bisa review setelah tanggal check-out lewat.",
  "This booking already has a review.": "Booking ini udah pernah dikasih ulasan.",
  "Rating 'dining' must be 1-5.": "Rating harus angka 1 sampai 5.",
  "Comment cannot be empty.": "Komentar nggak boleh kosong.",
  "Unable to connect to the server.": "Nggak bisa konek ke server. Cek internet dulu ya.",
  "Something went wrong. Please try again.": "Ada yang nggak beres. Coba lagi.",
  // Varian pesan dari sisi frontend
  "Unable to connect to server.": "Nggak bisa konek ke server. Cek internet dulu ya.",
  "Username atau password salah.": "Cek lagi username sama passwordnya, terus coba lagi.",
  "Registration failed.": "Daftar gagal. Cek data dulu, terus coba lagi.",
  "Please rate all required categories.": "Beri rating buat semua kategori yang wajib.",
  "Please write a review comment.": "Tulis komentar ulasanmu dulu.",
  "Please write a review comment": "Tulis komentar ulasanmu dulu.",
  "Failed to submit review.": "Ulasan gagal terkirim. Coba lagi.",
  "Admins cannot make bookings.": "Admin nggak bisa bikin booking. Pakai akun tamu aja.",
};

const FALLBACK_ID = "Ada yang nggak beres. Coba lagi.";

// Mengembalikan penjelasan Bahasa Indonesia untuk pesan error Inggris.
// Pesan yang tidak ada di peta memakai penjelasan umum.
export function indonesianExplanation(message) {
  if (!message) return "";
  if (ERROR_ID[message]) return ERROR_ID[message];
  if (/^Rating '[^']+' must be 1-5\.?$/.test(message)) {
    return "Rating harus angka 1 sampai 5.";
  }
  return FALLBACK_ID;
}

export default ERROR_ID;