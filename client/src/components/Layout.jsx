import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const titles = {
  '/': 'Dashboard',
  '/services': 'Services',
  '/alerts': 'Alerts',
  '/incidents': 'Incidents',
};

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const base = '/' + (location.pathname.split('/')[1] || '');
  let title = titles[location.pathname] || titles[base] || 'PulseOps';
  if (location.pathname.match(/^\/incidents\/.+/)) title = 'Incident Details';

  return (
    <div className="app-shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="app-main">
        <Navbar title={title} onMenuClick={() => setSidebarOpen(true)} />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
