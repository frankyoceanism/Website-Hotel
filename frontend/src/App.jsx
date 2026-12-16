import { Routes, Route, Navigate } from 'react-router'
import Overview from './pages/overview.jsx';
import Rooms from './pages/rooms.jsx';
import Experience from './pages/experiences.jsx';
import Bookings from './pages/bookings.jsx';
import MyBookings from './pages/myBookings.jsx';
import Admin from './pages/admin.jsx';
import GuestReviews from './pages/guestReviews.jsx';
import ResetPassword from './pages/resetPassword.jsx';


function App() {

  return (
   <Routes>
      <Route path="/" element={<Overview />}/>
      <Route path="/rooms" element={<Rooms/>}/>
      <Route path="/experiences" element={<Experience />}/>
      <Route path="/bookings" element={<Bookings/>}/>
      <Route path="/my-bookings" element={<MyBookings/>}/>
      <Route path="/reviews" element={<GuestReviews/>}/>
      <Route path="/admin/:section?" element={<Admin/>}/>
      <Route path="/reset-password" element={<ResetPassword/>}/>
      <Route path="*" element={<Navigate to="/" replace />}/>
    </Routes>
  );
}

export default App;