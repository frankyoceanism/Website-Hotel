import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../../data/authcontext.jsx'
import ExperienceDetailModal from './experience_detail.jsx'
import experiences from '../../data/experiences.js'
import './experiencesPage.css'

export default function ExperiencesPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // Buka detail experience otomatis saat dilewat dari footer (?experience=<title>)
  const experienceTitle = searchParams.get("experience")
  const detail = useMemo(
    () => (experienceTitle ? experiences.find((e) => e.title === experienceTitle) || null : null),
    [experienceTitle]
  )
  const { user, loading, openAuth } = useAuth()

  // sama seperti tombol Reserve di halaman Rooms
  const handleReserve = () => {
    if (loading) return
    if (!user) {
      openAuth('/bookings')
    } else if (user.role === 'admin' || user.role === 'owner') {
      navigate('/admin')
    } else {
      navigate('/bookings')
    }
  }

  return (
    <>
      <main className="xp">
        <header className="xp__intro">
          <h1>Experiences at Gloriana</h1>
          <p>Buat masa inapmu di Gloriana jadi lebih seru dengan pengalaman-pengalaman kami di Surabaya.
            Nikmati santai di Spa & Wellness, Airport Pickup biar perjalanan gampang, dan kenali budaya Jawa Timur di Kota Pahlawan.</p>
        </header>

        <div className="xp__list">
          {experiences.map((e) => (
            <section key={e.id} className="xp__item">
              <img src={e.image} alt={e.title} loading="lazy" />
              <div className="xp__text">
                <h2>{e.title}</h2>
                <p>{e.description}</p>
                <button
                  type="button"
                  className="xp__learn"
                  onClick={() =>
                    navigate(`/experiences?experience=${encodeURIComponent(e.title)}`)
                  }
                >
                  Learn More
                </button>
              </div>
            </section>
          ))}
        </div>

        <div className="xp__cta">
          <h2>Already Interested To Night With Us ?</h2>
          <button type="button" className="xp__reserve" onClick={handleReserve}>
            Reserve
          </button>
        </div>
      </main>

      {detail && (
        <ExperienceDetailModal
          experience={detail}
          onClose={() => navigate("/experiences")}
        />
      )}
    </>
  )
}
