import { useEffect, useState } from "react";
import BookingStepper from "./booking_stepper.jsx";
import DateStep from "./booking_date.jsx";
import RoomStep from "./booking_rooms.jsx";
import AddonStep from "./booking_addon.jsx";
import PaymentStep from "./booking_payment.jsx";
import VirtualAccountStep from "./booking_va.jsx";
import {
  searchAvailability,
  getExperiences,
  createBooking,
  getCurrentBooking,
  clearCurrentBooking,
  nightsBetween,
} from "../../data/bookingservice.js";
import { indonesianExplanation } from "../../data/errorMessages.js";
import "./booking.css";

const INITIAL = {
  checkIn: null, // "YYYY-MM-DD"
  checkOut: null,
  guests: 1,
  roomSelections: {}, // { "Standard": 2, "Deluxe": 1 }
  addonIds: [],
  bank: "BCA",
};

// Langkah: 1 tanggal, 2 kamar, 3 add-on, 4 pembayaran, 5 virtual account
function Booking() {
  const [step, setStep] = useState(1);
  const [data, setData] = useState(INITIAL);
  const [rooms, setRooms] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [booking, setBooking] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let batal = false;

    getExperiences()
      .then((list) => !batal && setExperiences(list))
      .catch((e) => !batal && setError(e.message));

    // refresh di langkah 5 tidak kehilangan booking yang masih menunggu bayar
    getCurrentBooking().then((saved) => {
      if (batal || !saved) return;
      setBooking(saved);
      setStep(5);
    });

    return () => {
      batal = true;
    };
  }, []);

  const update = (patch) => {
    setError("");
    setData((d) => ({ ...d, ...patch }));
  };

  // Recalculate rooms on date/guest change to refresh availability
  const handleSearch = async () => {
    setBusy(true);
    setError("");
    try {
      const list = await searchAvailability(data);
      setRooms(list);
      // Reset room selections when dates/guests change, but preserve if already valid
      const validSelections = {};
      let hasChanges = false;
      Object.entries(data.roomSelections).forEach(([name, qty]) => {
        const room = list.find((r) => r.name === name);
        const quantity = Number(qty);
        if (room && room.availableStock > 0 && Number.isFinite(quantity) && quantity > 0) {
          validSelections[name] = Math.min(quantity, room.availableStock);
          if (validSelections[name] !== qty) hasChanges = true;
        } else {
          hasChanges = true;
        }
      });
      if (hasChanges) {
        update({ roomSelections: validSelections });
      }
      setStep(2);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRoomChange = (newSelections) => {
    update({ roomSelections: newSelections });
  };

  const handleContinueFromRooms = () => {
    setStep(3);
  };

  const toggleAddon = (id) =>
    update({
      addonIds: data.addonIds.includes(id)
        ? data.addonIds.filter((x) => x !== id)
        : [...data.addonIds, id],
    });

  // Ringkasan dihitung di sini, dipakai langkah 3 dan 4
  const nights = data.checkIn && data.checkOut ? nightsBetween(data.checkIn, data.checkOut) : 0;
  const addons = experiences.filter((e) => data.addonIds.includes(e.id));
  const addonTotal = addons.reduce((sum, a) => sum + a.price, 0);

  // Calculate room totals from roomSelections
  const roomDetails = [];
  let roomTotal = 0;
  Object.entries(data.roomSelections).forEach(([name, rawQty]) => {
    const qty = Number(rawQty);
    const room = rooms.find((r) => r.name === name);
    if (room && Number.isFinite(qty) && qty > 0) {
      const subtotal = room.price * qty * nights;
      roomDetails.push({ name, qty, price: room.price, capacity: room.capacity, subtotal });
      roomTotal += subtotal;
    }
  });

  const summary = {
    ...data,
    roomDetails,
    addons,
    nights,
    roomTotal,
    addonTotal,
    total: roomTotal + addonTotal,
  };

  const handleConfirm = async () => {
    setBusy(true);
    setError("");
    try {
      // total tidak dikirim: server menghitung sendiri dari database
      const created = await createBooking({
        checkIn: data.checkIn,
        checkOut: data.checkOut,
        guests: data.guests,
        roomSelections: Object.entries(data.roomSelections)
          .map(([type, qty]) => ({ type, qty: Number(qty) }))
          .filter((selection) => Number.isInteger(selection.qty) && selection.qty > 0),
        addonIds: data.addonIds,
        bank: data.bank,
      });
      setBooking(created);
      setStep(5);
    } catch (e) {
      setError(e.message);
      // kamar baru saja diambil orang lain: kembali pilih kamar lagi
      if (e.status === 409) {
        // Instead of wiping, just refresh availability and show message
        setBusy(true);
        try {
          const list = await searchAvailability(data);
          setRooms(list);
          update({ roomSelections: {} }); // reset selections, user re-picks
          setError(e.message + " Ketersediaan diperbarui, silakan pilih kamar lagi.");
        } catch {
          // ignore
        } finally {
          setBusy(false);
        }
        setStep(2);
      }
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    clearCurrentBooking();
    setBooking(null);
    setData(INITIAL);
    setStep(1);
  };

  const goTo = (n) => {
    if (step < 5 && n < step) setStep(n);
  };

  return (
    <main className="bk">
      <div className="bk-inner">
        <BookingStepper step={step} onGo={goTo} />

        {error && (
          <p className="bk-error" role="alert">
            {error}
            <span className="bk-error__id">{indonesianExplanation(error)}</span>
          </p>
        )}

        {step > 1 && step < 5 && (
          <button type="button" className="bk-back" onClick={() => setStep(step - 1)}>
            ← Back
          </button>
        )}

        {step === 1 && (
          <DateStep
            checkIn={data.checkIn}
            checkOut={data.checkOut}
            guests={data.guests}
            busy={busy}
            onChange={update}
            onSearch={handleSearch}
          />
        )}

        {step === 2 && (
          <RoomStep
            rooms={rooms}
            guests={data.guests}
            roomSelections={data.roomSelections}
            onChange={handleRoomChange}
            onContinue={handleContinueFromRooms}
          />
        )}

        {step === 3 && (
          <AddonStep
            experiences={experiences}
            addonIds={data.addonIds}
            summary={summary}
            onToggle={toggleAddon}
            onNext={() => setStep(4)}
          />
        )}

        {step === 4 && (
          <PaymentStep
            summary={summary}
            busy={busy}
            onBank={(bank) => update({ bank })}
            onConfirm={handleConfirm}
          />
        )}

        {step === 5 && booking && <VirtualAccountStep booking={booking} onRestart={restart} />}
      </div>
    </main>
  );
}

export default Booking;
