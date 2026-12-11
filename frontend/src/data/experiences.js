const experiences = [
  {
    id: 'spa',
    tab: 'Spa & Wellness',
    title: 'Spa & Wellness',
    image: '/images/spa.jpg',
    price: 250000,
    hours: '09:00 AM – 06:00 PM',
    description:
      'Bersantai dengan berbagai perawatan relaksasi kami, dirancang buat bersantai dan nemuin tempat istirahat yang tenang di tengah hiruk-pikuk dan panasnya Surabaya.',
  },
  {
    id: 'cultural',
    tab: 'Cultural Experience',
    title: 'Cultural Experience',
    image: '/images/cultural.webp',
    price: 725000,
    hours: '10:00 AM – 06:00 PM',
    description:
      'Temukan warisan lokal Surabaya lewat kerajinan tradisional, tempat bersejarah, dan pengalaman unik dibimbing pemandu lokal kami.',
  },
  {
    id: 'airport',
    tab: 'Airport Transfer',
    title: 'Airport Transfer',
    image: '/images/airport.jpg',
    price: 200000,
    hours: '06:00 AM – 10:00 PM (Menyesuaikan kedatangan Anda)',
    description:
      'Perjalanan nyaman antara hotel dan Bandara Internasional Juanda (SUB) dengan jemput-antar pribadi kami.',
  },
  {
    id: 'culinary',
    tab: 'Culinary Journey',
    title: 'Culinary Journey',
    image: '/images/culinary.jpeg',
    price: 460000,
    hours: '11:00 AM – 06:00 PM',
    description:
      'Jelajahi kuliner Surabaya lewat hidangan tradisional Jawa Timur dan spot makanan lokal pilihan yang cocok dan terpercaya.',
  },
]

// Add-on baru dari admin yang belum punya tampilan khusus
export const defaultExperienceLook = {
  image: '/images/experience-default.svg',
  description: 'Pengalaman tambahan buat memperkaya masa menginap kamu.',
}

export default experiences