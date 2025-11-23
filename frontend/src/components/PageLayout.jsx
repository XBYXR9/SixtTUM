import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import PageTransition from './PageTransition.jsx';
import './PageLayout.css';

export default function PageLayout() {
  const [isExpanded, setIsExpanded] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const navigationItems = [
    { path: '/', label: 'Home', icon: '🏠' },
    { path: '/intake', label: 'Plan Trip', icon: '📝' },
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/summary', label: 'Bookings', icon: '📋' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const handleNavigate = (path) => {
    navigate(path);
    setIsExpanded(false);
  };

  const username = user?.displayName || user?.email?.split('@')[0] || 'User';

  return (
    <div className="page-shell">
      <header 
        className={`page-header ${isExpanded ? 'expanded' : ''}`}
        onMouseEnter={() => setIsExpanded(true)}
        onMouseLeave={() => setIsExpanded(false)}
      >
        <div className="header-top">
          <div className="brand-block">
            <div className="brand-mark">SIXT</div>
            <div>
              <p className="eyebrow">Trust Lab</p>
              <h1>SIXT Experience</h1>
            </div>
          </div>
          <div className="header-indicator">
            <span className="indicator-arrow">▼</span>
          </div>
        </div>
        
        <div className="header-expanded-content">
          <nav className="header-nav">
            {navigationItems.map((item) => (
              <button
                key={item.path}
                className={`nav-button ${location.pathname === item.path ? 'active' : ''}`}
                onClick={() => handleNavigate(item.path)}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </button>
            ))}
          </nav>
          
          <div className="header-user-section">
            <div className="user-greeting">
              <span className="greeting-text">Welcome,</span>
              <span className="username">{username}</span>
            </div>
            <button className="logout-button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>
      <main className="page-content">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
    </div>
  );
}
