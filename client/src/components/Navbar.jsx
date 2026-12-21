import { Menu, LogOut, UserCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Navbar = ({ title, onMenuClick }) => {
  const { user, logout } = useAuth();
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="menu-toggle" onClick={onMenuClick} aria-label="Open menu">
          <Menu size={20} />
        </button>
        <div>
          <h1 className="topbar-title">{title}</h1>
        </div>
      </div>
      <div className="topbar-right">
        <div className="user-chip">
          <UserCircle size={18} />
          <div className="user-chip-text">
            <span className="user-name">{user?.name || 'User'}</span>
            <span className="user-role">{user?.role || ''}</span>
          </div>
        </div>
        <button className="btn btn-ghost btn-sm logout-btn" onClick={logout} title="Log out">
          <LogOut size={16} />
          <span className="logout-label">Logout</span>
        </button>
      </div>
    </header>
  );
};

export default Navbar;
