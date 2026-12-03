import Navbar from '../components/navbar/navbar.jsx'
import RoomsMain from "../components/roomspage/room_main.jsx";
import Footer from '../components/footer/footer.jsx'

function Rooms(){
    return(
        <>
            <Navbar solid/>
            <RoomsMain/>
            <Footer/>

        </>
    );
}

export default Rooms;