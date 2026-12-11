import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';

const Navbar = () => {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [username, setUsername] = useState(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    const controller = new AbortController();
    axios.get(`${API_URL}/api/users/verify`, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setUsername(data.username ?? null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setUsername(null);
      });
    return () => controller.abort();
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await axios.post(`${API_URL}/api/users/logout`, {}, { withCredentials: true });
      localStorage.removeItem('nova_user');
      setUsername(null);
      setIsProfileMenuOpen(false);
      navigate('/');
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  return (
    <>
      <div className="announcement">
        Free delivery on orders over Rs. 5,000 <span>✦</span> Easy 7-day returns
      </div>
      
      <header className="site-header">
        <Link className="brand" to="/" aria-label="NOVA home">
          <span className="brand-mark">N</span> NOVA<span className="brand-dot">.</span>
        </Link>
        
        <nav className="site-nav" aria-label="Main navigation">
          <NavLink to="/" end>Home</NavLink>
          <a href="/#shop">Shop</a>
          <a href="/#categories">Categories</a>
          <NavLink to="/orders">My Orders</NavLink>
        </nav>
        
        <div className="header-actions">
          <a className="header-cart" href="/#shopping-cart">
            <span className="bag-icon" aria-hidden="true" /> Cart
          </a>
          
          <div className="profile-wrap">
            <button 
              className="profile-trigger" 
              type="button"
              aria-label={username ? `Account for ${username}` : 'Account'}
              aria-expanded={isProfileMenuOpen}
              aria-controls="profile-menu"
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            >
              {/* Show user's first letter, or 'A' for Account if logged out */}
              <span className="avatar">{username ? username.charAt(0).toUpperCase() : 'A'}</span>
              <span className="profile-label">{username || 'Account'}</span>
              <span className="profile-chevron" aria-hidden="true" />
            </button>
            
            <div id="profile-menu" className={`profile-menu ${isProfileMenuOpen ? '' : 'hidden'}`}>
              {username ? (
                <>
                  <Link to="/profile">My profile</Link>
                  <Link to="/orders" onClick={() => setIsProfileMenuOpen(false)}>My Orders</Link>
                  <button onClick={handleLogout} style={{ color: 'red', width: '100%' }}>Logout</button>
                </>
              ) : (
                <>
                  <Link to="/login">Log in</Link>
                  <Link to="/register">Register</Link>
                </>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
};

export default Navbar;
