import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { FiHome, FiClock, FiLogOut } from 'react-icons/fi';
import './index.css';

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <nav className="navbar" role="navigation" aria-label="Main navigation">
      <Link to="/" className="navbar-brand">AI Interview</Link>
      <div className="navbar-links">
        <Link to="/" className="nav-link"><FiHome /> Home</Link>
        <Link to="/history" className="nav-link"><FiClock /> History</Link>
        <span className="nav-user">Hi, {user.name}</span>
        <button onClick={handleLogout} className="nav-logout" aria-label="Logout"><FiLogOut /> Logout</button>
      </div>
    </nav>
  );
}

export default Navbar;
