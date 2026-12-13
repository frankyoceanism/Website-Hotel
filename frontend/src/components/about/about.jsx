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
          Terletak di tengah dinamika Kota Surabaya, 
          Gloriana menghadirkan suasana yang tenang dan nyaman, 
          jauh dari hiruk-pikuk perkotaan. Setiap kamar dirancang dengan sentuhan modern yang berpadu harmonis dengan unsur lokal. 
          Nikmati pengalaman bersantap yang istimewa, relaksasi melalui layanan spa, hingga pilihan tur kota yang telah disiapkan untuk menemani perjalanan Anda. 
          Baik untuk keperluan bisnis maupun liburan, Gloriana menawarkan pengalaman menginap yang berkesan, terutama melalui pilihan suite dengan panorama kota yang memukau.
        </p>
        
      </div>
    </section>
  );
}

export default About;