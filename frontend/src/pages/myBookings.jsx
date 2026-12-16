import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../data/authcontext.jsx";
import Navbar from "../components/navbar/navbar.jsx";
import MyBookings from "../components/booking/my_bookings.jsx";
import Footer from '../components/footer/footer.jsx'

function MyBookingsPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      navigate("/", { replace: true });
    } else if (user.role === "admin" || user.role === "owner") {
      navigate("/admin/bookings", { replace: true });
    }
  }, [user, loading, navigate]);

  if (loading || !user || user.role === "admin" || user.role === "owner") return null;

  return (
    <>
      <Navbar solid />
      <MyBookings />
      <Footer/>
    </>
  );
}

export default MyBookingsPage;
