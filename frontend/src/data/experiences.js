const experiences = [
  {
    id: 'spa',
    tab: 'Spa & Wellness',
    title: 'Spa & Wellness',
    image: '/images/spa.jpg',
    price: 250000,
    hours: '09:00 AM – 06:00 PM',
    description:
      'Unwind with our selection of relaxing treatments, designed to restore balance and offer a peaceful retreat from the pace of city life.',
  },
  {
    id: 'cultural',
    tab: 'Cultural Experience',
    title: 'Cultural Experience',
    image: '/images/cultural.webp',
    price: 725000,
    hours: '10:00 AM – 06:00 PM',
    description:
      'Discover Surabaya’s local heritage through traditional crafts, historical landmarks, and curated experiences led by local guides.',
  },
  {
    id: 'airport',
    tab: 'Airport Transfer',
    title: 'Airport Transfer',
    image: '/images/airport.jpg',
    price: 200000,
    hours: '06:00 AM – 10:00 PM (Depends on your arrival)',
    description:
      'Enjoy a convenient journey between the hotel and Juanda International Airport with our private pickup and drop-off service.',
  },
  {
    id: 'culinary',
    tab: 'Culinary Journey',
    title: 'Culinary Journey',
    image: '/images/culinary.jpeg',
    price: 460000,
    hours: '11:00 AM – 06:00 PM',
    description:
      'Explore Surabaya’s culinary heritage through East Java traditional dishes and carefully selected local food destinations.',
  },
]

// Add-on baru dari admin yang belum punya tampilan khusus
export const defaultExperienceLook = {
  image: '/images/experience-default.svg',
  description: 'An extra experience to enrich your stay.',
}

export default experiences
