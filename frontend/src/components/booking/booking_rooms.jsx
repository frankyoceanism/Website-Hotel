import { useState } from "react";
import { formatNum, roomLabel } from "../../data/bookingservice.js";
import RoomDetailsModal from "../roomspage/room_detail.jsx";

function RoomImages({ images = [], alt }) {
  const [i, setI] = useState(0);
  const many = images.length > 1;
  const go = (n) => setI((i + n + images.length) % images.length);

  return (
    <div className="bk-room__media">
      {images.length > 0 && <img src={images[i]} alt={alt} />}
      {many && (
        <>
          <button type="button" className="bk-room__arrow bk-room__arrow--prev" onClick={() => go(-1)} aria-label="Previous photo">‹</button>
          <button type="button" className="bk-room__arrow bk-room__arrow--next" onClick={() => go(1)} aria-label="Next photo">›</button>
          <div className="bk-room__dots">
            {images.map((_, n) => (
              <span key={n} className={`bk-dot${n === i ? " is-on" : ""}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function RoomStep({ rooms, guests, roomSelections, onChange, onContinue }) {
  const [detailRoom, setDetailRoom] = useState(null);

  const totalRooms = Object.values(roomSelections).reduce(
    (sum, qty) => sum + (Number.isFinite(Number(qty)) ? Math.max(0, Number(qty)) : 0),
    0
  );
  const combinedCapacity = rooms.reduce((sum, room) => {
    const rawQty = Number(roomSelections[room.name]);
    const qty = Number.isFinite(rawQty) ? Math.max(0, rawQty) : 0;
    return sum + qty * room.capacity;
  }, 0);

  const handleQtyChange = (roomName, delta, room) => {
    const current = roomSelections[roomName] || 0;
    const newQty = Math.max(0, current + delta);
    const available = room.availableStock || 0;
    const clamped = Math.min(newQty, available);
    const nextSelections = { ...roomSelections };
    if (clamped > 0) nextSelections[roomName] = clamped;
    else delete nextSelections[roomName];
    onChange(nextSelections);
  };

  const canContinue = totalRooms > 0 && combinedCapacity >= guests;

  return (
    <section>
      <h2 className="bk-title">Select your accommodations</h2>
      {rooms.length === 0 && (
        <p className="bk-note">
          Nggak ada tipe kamar aktif untuk tanggal ini. Coba tanggal lain.
        </p>
      )}
      <div className="bk-rooms">
        {rooms.map((room) => {
          const qty = roomSelections[room.name] || 0;
          const soldOut = room.soldOut === true || (room.availableStock !== undefined && room.availableStock <= 0);
          const fits = room.capacity >= 1;
          const isSelected = qty > 0;

          return (
            <article key={room.id} className={`bk-room${soldOut ? " is-soldout" : ""}${!fits ? " is-disabled" : ""}${isSelected ? " is-selected" : ""}`}>
              <RoomImages images={room.images} alt={roomLabel(room)} />
              <div className="bk-room__info">
                <div className="bk-room__top">
                  <h3>{roomLabel(room)}</h3>
                  <button
                    type="button"
                    className="bk-room__link"
                    onClick={() => setDetailRoom(room)}>
                    Room Details
                  </button>
                </div>
                <p className="bk-room__desc">{room.description}</p>
                <p className="bk-room__meta">
                  {room.size} · {room.bedType} · Up to {room.capacity} guests
                </p>
                <div className="bk-room__bottom">
                  <div className="bk-room__price">
                    <small>Rates from</small>
                    <strong>{formatNum(room.price)}</strong> IDR / Night
                  </div>
                  {soldOut ? (
                    <span className="bk-badge bk-badge--soldout">Sold Out</span>
                  ) : (
                    <div className="bk-qty">
                      <button
                        type="button"
                        className="bk-qty__btn"
                        onClick={() => handleQtyChange(room.name, -1, room)}
                        disabled={qty <= 0}
                        aria-label={`Decrease ${roomLabel(room)} quantity`}
                      >
                        −
                      </button>
                      <span className="bk-qty__val">{qty}</span>
                      <button
                        type="button"
                        className="bk-qty__btn"
                        onClick={() => handleQtyChange(room.name, +1, room)}
                        disabled={qty >= (room.availableStock || 0)}
                        aria-label={`Increase ${roomLabel(room)} quantity`}
                      >
                        +
                      </button>
                      <span className="bk-qty__stock">({room.availableStock} available)</span>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="bk-room__summary">
        <div className="bk-room__summary-row">
          <span>Total Rooms Selected</span>
          <strong>{totalRooms}</strong>
        </div>
        <div className="bk-room__summary-row">
          <span>Combined Capacity</span>
          <strong>{combinedCapacity} guests</strong>
        </div>
        <div className="bk-room__summary-row bk-room__summary-row--guests">
          <span>Total Guests</span>
          <strong>{guests}</strong>
        </div>
        {combinedCapacity < guests && (
          <p className="bk-room__warning">Combined capacity must be at least equal to total guests.</p>
        )}
        <button
          type="button"
          className="bk-pill bk-pill--continue"
          disabled={!canContinue}
          onClick={onContinue}
        >
          Continue
        </button>
      </div>

      {detailRoom && <RoomDetailsModal room={detailRoom} onClose={() => setDetailRoom(null)} />}
    </section>
  );
}

export default RoomStep;
