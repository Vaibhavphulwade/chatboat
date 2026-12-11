import React, { useState } from 'react';
import { Bot, Menu, X } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'student-portal', label: 'Student Portal' },
  { id: 'admin-login', label: 'Admin Login' },
];

export default function Navbar({ activeView, onNavigate }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (viewId) => {
    onNavigate(viewId);
    setMobileOpen(false);
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => handleNavClick('overview')}
          aria-label="CampusMate Home"
        >
          <span className="brand-mark" aria-hidden="true">
            <Bot size={20} strokeWidth={2.2} />
          </span>
          <span className="brand-text">
            <span className="brand-name">CampusMate</span>
            <span className="brand-sub">Smart Student Helpdesk</span>
          </span>
        </button>

        <nav className="nav-links-desktop" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${activeView === item.id ? 'active' : ''}`}
              onClick={() => handleNavClick(item.id)}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className={`nav-link nav-link-signin ${activeView === 'sign-in' ? 'active' : ''}`}
            onClick={() => handleNavClick('sign-in')}
          >
            Sign In
          </button>
        </nav>

        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <nav className="mobile-drawer" aria-label="Mobile Navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${activeView === item.id ? 'active' : ''}`}
              onClick={() => handleNavClick(item.id)}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className={`nav-link nav-link-signin ${activeView === 'sign-in' ? 'active' : ''}`}
            onClick={() => handleNavClick('sign-in')}
          >
            Sign In
          </button>
        </nav>
      )}
    </header>
  );
}
