import Navbar from '../components/navbar/navbar.jsx';
import Hero from '../components/hero/hero.jsx';
import About from '../components/about/about.jsx';
import Accommodations from '../components/accomodations/accomo.jsx';
import Experience from '../components/experience/experience.jsx';
import Maps from '../components/maps/maps.jsx';

function Overview() {
  return (
    <>
      <Navbar/> 
      <Hero />
      <About />
      <Accommodations />
      <Experience />
      <Maps/>
    </>
  );
}

export default Overview;