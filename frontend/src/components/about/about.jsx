import './about.css';

function About() {
  return (
    <section id="about" className="about-section">
      <div className="about-container">
        
        {/* UBAH JUDUL DI SINI */}
        <h2 className="about-title">
          A TRANQUIL RETREAT IN THE MIDDLE OF SURABAYA
        </h2>

        {/* UBAH DESKRIPSI (LOKASI & PENGALAMAN) DI SINI */}
        <p className="about-description">
          Lokasi Gloriana ada di tengah hiruk-pikuk Surabaya, tapi masuk ke dalam hotel rasanya langsung beda — tenang dan nyaman. Kamarnya modern, tapi tetap ada sentuhan lokalnya. Makanannya enak, spanya bikin rileks, dan ada tur kota yang udah disiapin kalau kamu mau jalan-jalan. Mau buat kerja atau liburan santai sama-sama cocok, terutama dari suite yang pemandangannya keren banget.
        </p>
        
      </div>
    </section>
  );
}

export default About;