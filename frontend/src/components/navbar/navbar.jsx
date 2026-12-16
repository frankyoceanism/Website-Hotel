import { useState, useEffect, useRef, forwardRef } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../data/authcontext.jsx';
import HotelBar from '../hotel-bar/HotelBar.jsx';
import './navbar.css';

// Tab untuk varian admin. Tiap tab adalah rute, jadi tombol Back browser tetap berfungsi.
const ADMIN_TABS = [
  ['/admin', 'Dashboard'],
  ['/admin/bookings', 'Bookings'],
  ['/admin/rooms', 'Rooms'],
  ['/admin/users', 'Users'],
  ['/admin/addons', 'Add-ons'],
  ['/admin/ratings', 'Ratings'],
];

// Halaman yang TIDAK menampilkan HotelBar
const HIDE_HOTEL_BAR_ON = ['/bookings', '/reviews', '/my-bookings'];

// Halaman yang HotelBar-nya selalu solid (tidak ada mode transparan di hero)
const HOTEL_BAR_ALWAYS_SOLID = ['/bookings', '/experiences', '/reviews', '/my-bookings', '/rooms'];

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
    </svg>
  );
}

// variant="admin" -> navbar navy dengan tab admin; selain itu navbar publik seperti biasa
const Navbar = forwardRef(({ solid = false, variant = 'default' }, ref) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const menuRef = useRef(null);
  const navRef = useRef(null);
  const barRef = useRef(null);

  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, loading, openAuth, logout } = useAuth();

  const isAdminBar = variant === 'admin';
  const currentPath = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  const showHotelBar = !isAdminBar && !HIDE_HOTEL_BAR_ON.includes(currentPath);

  useEffect(() => {
    const update = () => {
      const nav = navRef.current;
      const bar = barRef.current;
      if (!nav) return;
      const navH = nav.offsetHeight;
      const barH = bar?.offsetHeight ?? 0;
      document.documentElement.style.setProperty('--navbar-h', `${navH}px`);
      document.documentElement.style.setProperty('--header-h', `${navH + barH}px`);
    };
    update();
    const roNav = new ResizeObserver(update);
    const roBar = new ResizeObserver(update);
    roNav.observe(navRef.current);
    if (barRef.current) roBar.observe(barRef.current);
    return () => {
      roNav.disconnect();
      roBar.disconnect();
    };
  }, [showHotelBar]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Tutup popup profil saat klik di luar atau tekan Esc
  useEffect(() => {
    if (!menuOpen) return;

    const onClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const showSolid = solid || isScrolled;
  const barClass = isAdminBar
    ? 'navbar-admin'
    : showSolid
      ? 'navbar-solid'
      : 'navbar-transparent';

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <>
      <nav className={`navbar-container ${barClass}`} ref={(node) => { navRef.current = node; if (typeof ref === 'function') ref(node); else if (ref) ref.current = node; }}>
        {isAdminBar ? (
          <div className="navbar-brand">Gloriana</div>
        ) : (
          <div className="navbar-brand navbar-brand--with-logo">
            <img src="/logo_transparant.png" alt="" className="navbar-brand__icon" />
            <span>Gloriana</span>
          </div>
        )}

        {isAdminBar && (
          <div className="admin-tabs" role="navigation" aria-label="Admin">
            {ADMIN_TABS.map(([to, label]) => (
              <Link
                key={to}
                to={to}
                className={`admin-tab ${currentPath === to ? 'is-active' : ''}`}
                aria-current={currentPath === to ? 'page' : undefined}
              >
                {label}
              </Link>
            ))}
          </div>
        )}

        <div className="nav-actions">
          {!isAdminBar && (
            <>
              <NavLink to="/" end>
                Overview
              </NavLink>

              <NavLink to="/rooms">
                Accommodations
              </NavLink>

              <NavLink to="/experiences">
                Experiences
              </NavLink>
            </>
          )}

          {loading ? (
            // Menahan tempat selama status login dicek, supaya tidak berkedip
            <button className="btn-text" style={{ visibility: 'hidden' }} tabIndex={-1} aria-hidden="true">
              SIGN IN
            </button>
          ) : user ? (
            <div className="nav-profile" ref={menuRef}>
              <button
                type="button"
                className="nav-avatar"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Menu profil"
                aria-expanded={menuOpen}
              >
                <UserIcon />
              </button>

              {menuOpen && (
                <div className="nav-menu" role="menu">
                  <div className="nav-menu__user">{user.username}</div>
                  {user.role === 'admin' || user.role === 'owner' ? (
                    isAdminBar ? (
                      <Link to="/" role="menuitem" onClick={() => setMenuOpen(false)}>
                        View website
                      </Link>
                    ) : (
                      <Link to="/admin" role="menuitem" onClick={() => setMenuOpen(false)}>
                        Admin Dashboard
                      </Link>
                    )
                  ) : (
                    <>
                      <Link to="/bookings" role="menuitem" onClick={() => setMenuOpen(false)}>
                        Make a Reservation
                      </Link>

                      <Link to="/my-bookings" role="menuitem" onClick={() => setMenuOpen(false)}>
                        Your Bookings
                      </Link>
                    </> 
                  )}

                  <button type="button" role="menuitem" onClick={handleLogout}>
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button className="btn-text" onClick={() => openAuth()}>SIGN IN</button>
          )}
        </div>
      </nav>
      {showHotelBar && (
        <HotelBar
          scrolled={showSolid || HOTEL_BAR_ALWAYS_SOLID.includes(currentPath)}
          currentPath={currentPath}
          ref={barRef}
        />
      )}
    </>
  );
});

export default Navbar;