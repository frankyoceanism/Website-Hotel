import { Navigate, useParams } from "react-router";
import { useAuth } from "../data/authcontext.jsx";
import Navbar from "../components/navbar/navbar.jsx";
import AdminPanel from "../components/admin/admin_panel.jsx";

const SECTIONS = ["bookings", "rooms", "users", "addons", "ratings"];

// Rute: /admin, /admin/bookings, /admin/rooms, /admin/users, /admin/addons, /admin/ratings
function Admin() {
  const { user, loading } = useAuth();
  const { section } = useParams();

  if (loading) return null;
  if (!user || (user.role !== "admin" && user.role !== "owner")) return <Navigate to="/" replace />;
  if (section && !SECTIONS.includes(section)) return <Navigate to="/admin" replace />;

  return (
    <>
      <Navbar variant="admin" />
      <AdminPanel section={section || "dashboard"} />
    </>
  );
}

export default Admin;
