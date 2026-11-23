import Navbar from '../components/navbar/navbar.jsx'
import experiences from '../data/experience.js'
import './experiencesPage.css'

export default function ExperiencesPage() {
  return (
    <>
      <Navbar solid />
      <main className="xp">
        <header className="xp__intro">
          <h1>Experiences</h1>
          <p>Add these to your stay when you reserve a room.</p>
        </header>

        <div className="xp__list">
          {experiences.map((e) => (
            <section key={e.id} className="xp__item">
              <img src={e.image} alt={e.title} loading="lazy" />
              <div className="xp__text">
                <h2>{e.title}</h2>
                <p>{e.description}</p>
              </div>
            </section>
          ))}
        </div>
      </main>
    </>
  )
}
