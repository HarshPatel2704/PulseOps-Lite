import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Server, Bell, AlertTriangle, Activity, X } from 'lucide-react';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/services', label: 'Services', icon: Server },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/incidents', label: 'Incidents', icon: AlertTriangle },
];

const Sidebar = ({ open, onClose }) => {
  return (
    <>
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <Activity size={20} />
          </div>
          <div className="brand-text">
            <span className="brand-name">PulseOps</span>
            <span className="brand-sub">Lite</span>
          </div>
          <button className="sidebar-close" onClick={onClose} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>
        <nav className="sidebar-nav">
          <p className="nav-section-label">Operations</p>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item-link ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-env">
            <span className="env-dot" />
            <span>Cloud Incident Platform</span>
          </div>
        </div>
      </aside>
      {open && <div className="sidebar-overlay" onClick={onClose} />}
    </>
  );
};

export default Sidebar;
