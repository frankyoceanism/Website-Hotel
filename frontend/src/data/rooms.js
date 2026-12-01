// Isi tampilan tiap tipe kamar (deskripsi, foto, fasilitas).
// Harga dan kapasitas di sini hanya cadangan: yang dipakai di halaman booking
// selalu data dari database lewat /api/room-types dan /api/rooms/availability.
// Nama (name) HARUS sama dengan kolom tipe_kamar di tabel rooms.

const photos = (slug) => [1, 2, 3].map((n) => `/images/rooms/${slug}-${n}.svg`);

const rooms = [
  {
    id: 1,
    name: "Standard",
    category: "ROOMS",
    price: 350000,
    description:
      "A comfortable accommodation designed for a relaxing stay, featuring a warm interior and thoughtfully selected amenities.",
    size: "28 m²",
    capacity: 2,
    bedType: "Queen Bed",
    images: standard.jpg("standard"),
    amenities: ["Air Conditioning", "Private Bathroom", "Complimentary Wi-Fi", "Smart Television"],
  },
  {
    id: 2,
    name: "Deluxe",
    category: "ROOMS",
    price: 550000,
    description:
      "An elevated accommodation offering additional space, refined interiors, and a peaceful atmosphere.",
    size: "35 m²",
    capacity: 2,
    bedType: "King Bed",
    images: deluxe.jpg("deluxe"),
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
      "A spacious retreat combining premium comfort, elegant details, and carefully curated room amenities.",
    size: "42 m²",
    capacity: 3,
    bedType: "King Bed",
    images: premium.jpg("premium"),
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
      "A distinctive suite experience featuring generous living space, sophisticated interiors, and exclusive comforts.",
    size: "55 m²",
    capacity: 4,
    bedType: "King Bed",
    images: exclusive.jpg("exclusive"),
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
      "A family-friendly suite with a separate sitting area, ideal for longer stays and small groups.",
    size: "48 m²",
    capacity: 5,
    bedType: "King Bed + Sofa Bed",
    images: suite.jpg("suite"),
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
      "Our most distinguished accommodation, offering exceptional space, privacy, and an elevated residential experience.",
    size: "85 m²",
    capacity: 6,
    bedType: "King Bed",
    images: presidential.jpg("presidential"),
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
  description: "A thoughtfully prepared room for a comfortable stay.",
  size: "—",
  bedType: "—",
  images: ["/images/rooms/default.svg"],
  amenities: ["Air Conditioning", "Private Bathroom", "Complimentary Wi-Fi"],
};

export default rooms;
