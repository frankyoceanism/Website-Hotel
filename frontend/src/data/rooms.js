// Isi tampilan tiap tipe kamar (deskripsi, foto, fasilitas).
// Harga dan kapasitas di sini hanya cadangan: yang dipakai di halaman booking
// selalu data dari database lewat /api/room-types dan /api/rooms/availability.
// Nama (name) HARUS sama dengan kolom tipe_kamar di tabel rooms.

const photos = (slug) => [`/images/rooms/${slug}.jpg`];

const rooms = [
  {
    id: 1,
    name: "Standard",
    category: "ROOMS",
    price: 350000,
    description:
      "Kamar nyaman buat istirahat santai, interior hangat, fasilitas lengkap yang dipilih buat kenyamanan kamu.",
    size: "28 m²",
    capacity: 2,
    bedType: "Queen Bed",
    images: photos("standard"),
    amenities: ["Air Conditioning", "Private Bathroom", "Complimentary Wi-Fi", "Smart Television"],
  },
  {
    id: 2,
    name: "Deluxe",
    category: "ROOMS",
    price: 550000,
    description:
      "Lebih luas, interior lebih halus, suasana lebih tenang — upgrade yang terasa bedanya.",
    size: "35 m²",
    capacity: 2,
    bedType: "King Bed",
    images: photos("deluxe"),
    amenities: [
      "Air Conditioning",
      "Private Bathroom",
      "Complimentary Wi-Fi",
      "Smart Television",
      "Private Balcony",
    ],
  },
  {
    id: 3,
    name: "Premium",
    category: "ROOMS",
    price: 950000,
    description:
      "Lebih premium, cocok keluarga dengan ruang duduk terpisah, pas buat menginap lama atau kelompok kecil.",
    size: "42 m²",
    capacity: 3,
    bedType: "King Bed",
    images: photos("premium"),
    amenities: [
      "Air Conditioning",
      "Private Bathroom",
      "Complimentary Wi-Fi",
      "Smart Television",
      "Private Balcony",
      "Bathtub",
    ],
  },
  {
    id: 4,
    name: "Exclusive",
    category: "SUITE",
    price: 1750000,
    description:
      "Pengalaman suite yang khas: ruang tamu luas, interior canggih, kenyamanan eksklusif di setiap sudut.",
    size: "55 m²",
    capacity: 4,
    bedType: "King Bed",
    images: photos("exclusive"),
    amenities: [
      "Air Conditioning",
      "Private Bathroom",
      "Complimentary Wi-Fi",
      "Smart Television",
      "Private Balcony",
      "Bathtub",
      "Separate Living Area",
    ],
  },
  {
    id: 5,
    name: "Suite",
    category: "SUITE",
    price: 2500000,
    description:
      "Ruang yang lega, kenyamanan autentik, detail elegan, fasilitas kamar dipilih-cara-sadar biar makin nyaman.",
    size: "48 m²",
    capacity: 5,
    bedType: "King Bed + Sofa Bed",
    images: photos("suite"),
    amenities: [
      "Air Conditioning",
      "Private Bathroom",
      "Complimentary Wi-Fi",
      "Smart Television",
      "Private Balcony",
      "Separate Living Area",
    ],
  },
  {
    id: 6,
    name: "Presidential",
    category: "SUITE",
    price: 3500000,
    description:
      "Akomodasi paling bergengsi kami: ruang luar biasa, privasi terjaga, pengalaman menginap yang beda level.",
    size: "85 m²",
    capacity: 6,
    bedType: "King Bed",
    images: photos("presidential"),
    amenities: [
      "Air Conditioning",
      "Private Bathroom",
      "Complimentary Wi-Fi",
      "Smart Television",
      "Private Balcony",
      "Bathtub",
      "Separate Living Area",
      "Private Dining Area",
    ],
  },
];

// Tipe kamar yang dibuat admin tapi belum punya tampilan khusus di atas
export const defaultRoomLook = {
  category: "ROOMS",
  description: "Kamar yang disiapkan dengan penuh perhatian buat istirahat yang nyaman.",
  size: "—",
  bedType: "—",
  images: ["/images/rooms/default.svg"],
  amenities: ["Air Conditioning", "Private Bathroom", "Complimentary Wi-Fi"],
};

export default rooms;