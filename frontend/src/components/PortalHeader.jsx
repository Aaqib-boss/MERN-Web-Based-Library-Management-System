import React from 'react';
import { useAuth } from '../context/AuthContext';

export const PortalHeader = () => {
  const { showToast } = useAuth();

  const handleCatalogSearchClick = (e) => {
    e.preventDefault();
    showToast('Please sign in to search the live library catalog.', 'info');
  };

  const handleScrollToFooter = (e) => {
    e.preventDefault();
    const footer = document.querySelector('.site-footer');
    if (footer) {
      footer.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="portal-header">
      <div className="portal-header-inner">
        
        {/* Left Side: Premium Logo & Branding */}
        <div className="portal-header-left">
          <div className="premium-logo-container">
            <svg 
              className="premium-logo-svg" 
              width="38" 
              height="38" 
              viewBox="0 0 24 24" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="gold-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff9d6" />
                  <stop offset="50%" stopColor="#ffd700" />
                  <stop offset="100%" stopColor="#c79c1e" />
                </linearGradient>
                <filter id="gold-glow-filter" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>
              {/* Premium Crown of Authority */}
              <path 
                d="M4 9L7.5 12.5L12 7L16.5 12.5L20 9L18.5 16.5L5.5 16.5L4 9Z" 
                fill="url(#gold-grad)" 
                filter="url(#gold-glow-filter)"
              />
              {/* Open Book of Knowledge */}
              <path 
                d="M3 20.5C7.5 19 12 19 12 19C12 19 16.5 19 21 20.5V17C16.5 15.5 12 15.5 12 15.5C12 15.5 7.5 15.5 3 17V20.5Z" 
                fill="url(#gold-grad)" 
                filter="url(#gold-glow-filter)"
              />
              {/* Center Page Split */}
              <path 
                d="M12 15.5V19" 
                stroke="#05070c" 
                strokeWidth="1.5" 
                strokeLinecap="round"
              />
            </svg>
            <div className="premium-brand-wrapper">
              <span className="premium-logo-text">APEX</span>
              <span className="premium-logo-divider">|</span>
              <span className="premium-system-subtitle">Library Management System</span>
            </div>
          </div>
        </div>

        {/* Center: Library Links */}
        <div className="portal-header-center">
          <nav className="portal-nav">
            <a href="#catalog-preview" className="portal-nav-link" onClick={handleCatalogSearchClick}>
              <span className="nav-icon">📚</span> Search Catalog
            </a>
            <a href="#branches-info" className="portal-nav-link" onClick={handleScrollToFooter}>
              <span className="nav-icon">🏢</span> Our Branches
            </a>
            <a href="#contact-support" className="portal-nav-link" onClick={handleScrollToFooter}>
              <span className="nav-icon">📞</span> Hours & Contact
            </a>
          </nav>
        </div>

        {/* Right Side: Portal Access Badge */}
        <div className="portal-header-right">
          <div className="portal-status-badge">
            <span className="status-ping-dot"></span>
            <span className="status-label">PUBLIC GATEWAY</span>
          </div>
        </div>

      </div>
    </header>
  );
};
