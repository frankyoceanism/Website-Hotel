import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useAuth } from "../../data/authcontext.jsx";
import staticRooms from "../../data/rooms";
import { getRoomTypes } from "../../data/bookingservice.js";
import RoomDetailsModal from "./room_detail";
import "./room_main.css";

function RoomShowcase() {
  const [live, setLive] = useState({}); // harga & kapasitas terbaru dari database
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading, openAuth } = useAuth();

  const rooms = useMemo(
    () => staticRooms.map((r) => ({ ...r, ...(live[r.name] || {}) })),
    [live]
  );

  // Buka detail kamar otomatis saat dilewat dari footer (?room=<nama>)
  const roomName = searchParams.get("room")
  const paramRoom = useMemo(
    () => (roomName ? rooms.find((r) => r.name === roomName) || null : null),
    [roomName, rooms]
  );

  useEffect(() => {
    let batal = false;
    getRoomTypes()
      .then((types) => !batal && setLive(types))
      .catch(() => {}); // kalau server mati, pakai data cadangan
    return () => {
      batal = true;
    };
  }, []);

  const handleReserve = () => {
    if (loading) return; // status login masih dicek

    if (!user) {
      openAuth("/bookings"); // login dulu, setelah berhasil langsung ke booking
    } else if (user.role === "admin" || user.role === "owner") {
      navigate("/admin");
    } else {
      navigate("/bookings");
    }
  };

  return (
    <main className="rooms-page">

      {/* ACCOMMODATION HEADER */}
      <section className="rooms-intro">
        <h1>Accommodation at Gloriana</h1>
        <p>
          Semua kamar di sini diurus dengan teliti biar nyaman banget. Dari
          paviliun yang luas sampai suite yang pribadinya terjaga, nginap di
          Gloriana bikin istirahat, privasi, dan pelayanannya nggak ribet di
          tengah kota Surabaya.
        </p>
      </section>


      {/* ALL STAYS INCLUDE */}
      <section className="all-stays">
        <h2>All stays include</h2>
        <div className="amenities-grid">
          <div className="amenity-item">
            Welcome Refreshment
          </div>
          <div className="amenity-item">
            Daily Breakfast
          </div>
          <div className="amenity-item">
            Swimming Pool Access
          </div>
          <div className="amenity-item">
            Premium Bathroom Amenities
          </div>
        </div>
        <button
          className="reserve-button"
          onClick={handleReserve}>
          Reserve
        </button>
      </section>


      {/* ROOM CATEGORIES */}
      <section className="room-categories">
        <div className="room-grid">
          {rooms.map((room) => (
            <article className="room-card" key={room.id}>
              <div className="room-card-image">
                <img
                  src={room.images[0]}
                  alt={`${room.name} accommodation`}
                  loading="lazy"/>
              </div>
              <div className="room-card-content">
                <span className="room-category">
                  {room.category}
                </span>
                <h3>{room.name}</h3>
                <p>{room.description}</p>
                <button
                  className="room-details-button"
                  onClick={() => navigate(`/rooms?room=${encodeURIComponent(room.name)}`)}>
                  View Details
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>


      {/* EXPERIENCES OFFERS */}
      <section className="experience-offer">

        <h2>Experiences offers</h2>

        <p>
          Temukan berbagai penawaran pengalaman kami di AmbaVille.
        </p>

        <button
          onClick={() => navigate("/experiences")}
        >
          Discover it
        </button>

      </section>


      {/* ROOM DETAILS MODAL */}
      {paramRoom && (
        <RoomDetailsModal
          room={paramRoom}
          onClose={() => navigate("/rooms")}
        />
      )}

    </main>
  );
}

export default RoomShowcase;
