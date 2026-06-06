import React from 'react';
import { useAuth } from '../context/AuthContext';

export const Footer = () => {
  const { settings } = useAuth();
  const currentYear = new Date().getFullYear();

  const defaults = {
    libraryName: 'Apex Library',
    address: '123 Library St, Cityville',
    phone: '+1 (555) 123-4567',
    email: 'info@apexlibrary.com',
    description: 'Your premium neighborhood knowledge hub and archive center.',
    whatsappUrl: 'https://www.whatsapp.com',
    instagramUrl: 'https://www.instagram.com',
    twitterUrl: 'https://x.com',
    facebookUrl: 'https://www.facebook.com',
    branches: 'Central Hub - 123 Library St\nEastside Study - 45 East Ave\nWestside Annex - 78 West Blvd',
    workingHours: 'Mon - Sat: 8:00 AM – 6:00 PM\nSunday: Closed',
    mapEmbedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3153.019450047199!2d-122.41941528468165!3d37.77492977975951!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8085808c5e8b45b7%3A0x5f9c8e5e6f0c5f9c!2sSan%20Francisco%20Public%20Library!5e0!3m2!1sen!2sus!4v1618378223357!5m2!1sen!2sus'
  };

  const getMapEmbedUrl = (url) => {
    if (!url) return '';
    if (url.includes('/maps/embed') || url.includes('output=embed')) {
      return url;
    }
    try {
      const searchMatch = url.match(/\/maps\/search\/([^\/\?#]+)/);
      const placeMatch = url.match(/\/maps\/place\/([^\/\?#]+)/);
      const location = (searchMatch && searchMatch[1]) || (placeMatch && placeMatch[1]);
      if (location) {
        return `https://maps.google.com/maps?q=${location}&output=embed`;
      }
    } catch (e) {
      console.error('Error parsing map URL:', e);
    }
    if (url.startsWith('http://') || url.startsWith('https://')) {
      try {
        const urlObj = new URL(url);
        const q = urlObj.searchParams.get('q');
        const query = urlObj.searchParams.get('query');
        if (q) return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&output=embed`;
        if (query) return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
      } catch (e) {
        // ignore parsing errors
      }
      return `https://maps.google.com/maps?q=${encodeURIComponent(url)}&output=embed`;
    }
    return `https://maps.google.com/maps?q=${encodeURIComponent(url)}&output=embed`;
  };

  const getPlatformIcon = (platform) => {
    switch (platform.toLowerCase()) {
      case 'linkedin':
        return (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.779-1.75-1.75s.784-1.75 1.75-1.75 1.75.779 1.75 1.75-.784 1.75-1.75 1.75zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
          </svg>
        );
      case 'youtube':
        return (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.108C19.53 3.5 12 3.5 12 3.5s-7.53 0-9.388.555A3.002 3.002 0 0 0 .502 6.163C0 8.07 0 12 0 12s0 3.93.502 5.837a3.003 3.003 0 0 0 2.11 2.108C4.47 20.5 12 20.5 12 20.5s7.53 0 9.388-.555a3.002 3.002 0 0 0 2.11-2.108C24 15.93 24 12 24 12s0-3.93-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
          </svg>
        );
      case 'github':
        return (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.464-1.11-1.464-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.137 20.162 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
          </svg>
        );
      case 'tiktok':
        return (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.17-2.86-.74-3.94-1.74-.22-.2-.41-.43-.58-.67-.02 2.44-.02 4.88-.01 7.32-.03 2.1-.64 4.28-2.17 5.72-1.62 1.57-4.04 2.22-6.24 1.89-2.36-.27-4.63-1.85-5.52-4.13-.98-2.36-.61-5.26 1.01-7.23 1.51-1.92 4.13-2.8 6.51-2.28v4.17c-1.24-.31-2.62-.03-3.6 0.73-.91.68-1.4 1.86-1.24 3-.1 1.25.9 2.39 2.03 2.87.97.43 2.13.31 3-.23.77-.47 1.25-1.32 1.28-2.22-.01-5.6-.01-11.2 0-16.8z"/>
          </svg>
        );
      case 'pinterest':
        return (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.41 7.61 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.966 1.406-5.966s-.359-.715-.359-1.777c0-1.663.967-2.906 2.17-2.906 1.023 0 1.518.769 1.518 1.69 0 1.03-.655 2.568-.994 3.995-.283 1.195.597 2.17 1.777 2.17 2.133 0 3.772-2.249 3.772-5.493 0-2.873-2.064-4.882-5.005-4.882-3.41 0-5.41 2.561-5.41 5.202 0 1.03.397 2.133.892 2.734a.362.362 0 0 1 .083.344l-.328 1.34c-.053.22-.176.269-.406.163-1.52-.707-2.47-2.929-2.47-4.718 0-3.842 2.791-7.371 8.049-7.371 4.227 0 7.513 3.011 7.513 7.04 0 4.2-2.648 7.585-6.326 7.585-1.235 0-2.397-.641-2.793-1.399l-.762 2.906c-.276 1.058-1.024 2.383-1.524 3.194a12.017 12.017 0 0 0 3.658.566c6.62 0 11.99-5.367 11.99-11.987C24.01 5.367 18.636 0 12.017 0z"/>
          </svg>
        );
      case 'reddit':
        return (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M24 11.5c0-1.65-1.35-3-3-3-.96 0-1.86.48-2.42 1.24-1.64-1-3.85-1.64-6.29-1.72l1.37-4.31 4.14.92c.04 1.09.93 1.97 2.03 1.97 1.1 0 2-1 2-2s-.9-2-2-2c-1.02 0-1.85.77-1.97 1.77L13.1 1.4c-.11-.03-.22 0-.3.07-.08.06-.12.16-.12.26l-1.53 4.8c-2.49.04-4.75.68-6.42 1.7-.56-.74-1.45-1.23-2.43-1.23-1.65 0-3 1.35-3 3 0 1.12.62 2.1 1.54 2.6-.04.3-.06.6-.06.9 0 3.86 4.49 7 10 7s10-3.14 10-7c0-.3-.02-.6-.06-.9.92-.5 1.54-1.48 1.54-2.6zM6 13.5c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2zm10.98 4.29c-1.03 1.03-3 1.11-3.48 1.11-.48 0-2.45-.08-3.48-1.11-.19-.19-.19-.52 0-.71.2-.2.52-.2.72 0 .76.76 2.22.82 2.76.82.55 0 2-.06 2.76-.82.2-.2.52-.2.72 0 .19.19.19.52 0 .71zm-.48-2.29c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/>
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/>
          </svg>
        );
    }
  };

  const activeSettings = { ...defaults, ...settings };

  const branchesList = (activeSettings.branches || defaults.branches)
    .split('\n')
    .filter((line) => line.trim() !== '');

  const hoursList = (activeSettings.workingHours || defaults.workingHours)
    .split('\n')
    .filter((line) => line.trim() !== '');

  return (
    <footer className="site-footer">
      <div className="footer-content">
        <div className="footer-brand">
          <div className="d-flex align-center gap-sm">
            <svg 
              className="premium-logo-svg" 
              width="32" 
              height="32" 
              viewBox="0 0 24 24" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
              style={{ filter: 'drop-shadow(0 0 8px rgba(255, 215, 0, 0.45))' }}
            >
              <defs>
                <linearGradient id="gold-grad-footer" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff9d6" />
                  <stop offset="50%" stopColor="#ffd700" />
                  <stop offset="100%" stopColor="#c79c1e" />
                </linearGradient>
              </defs>
              <path 
                d="M4 9L7.5 12.5L12 7L16.5 12.5L20 9L18.5 16.5L5.5 16.5L4 9Z" 
                fill="url(#gold-grad-footer)" 
              />
              <path 
                d="M3 20.5C7.5 19 12 19 12 19C12 19 16.5 19 21 20.5V17C16.5 15.5 12 15.5 12 15.5C12 15.5 7.5 15.5 3 17V20.5Z" 
                fill="url(#gold-grad-footer)" 
              />
              <path 
                d="M12 15.5V19" 
                stroke="#000000" 
                strokeWidth="1.5" 
                strokeLinecap="round"
              />
            </svg>
            <span className="footer-title" style={{ marginTop: 0 }}>
              {activeSettings.libraryName || 'Apex Library'}
            </span>
          </div>
          <p className="footer-description" style={{ marginTop: 12 }}>
            {activeSettings.description || defaults.description}
          </p>
          <div className="footer-social">
            {settings.whatsappUrl !== '' && (
              <a href={activeSettings.whatsappUrl || defaults.whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="whatsapp-link">
                <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor">
                  <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232"/>
                </svg>
              </a>
            )}
            {settings.instagramUrl !== '' && (
              <a href={activeSettings.instagramUrl || defaults.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="instagram-link">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
                </svg>
              </a>
            )}
            {settings.twitterUrl !== '' && (
              <a href={activeSettings.twitterUrl || defaults.twitterUrl} target="_blank" rel="noopener noreferrer" aria-label="Twitter" className="twitter-link">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </a>
            )}
            {settings.facebookUrl !== '' && (
              <a href={activeSettings.facebookUrl || defaults.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="facebook-link">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </a>
            )}
            {(activeSettings.customSocialLinks || []).map((link, idx) => {
              if (!link.url) return null;
              const platformLower = link.platform.toLowerCase();
              return (
                <a 
                  key={idx} 
                  href={link.url} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  aria-label={link.platform} 
                  className={`${platformLower}-link`}
                >
                  {getPlatformIcon(link.platform)}
                </a>
              );
            })}
          </div>
        </div>

        <div className="footer-info">
          <h4>Contact & Location</h4>
          <p><strong>Address:</strong> {activeSettings.address}</p>
          <p><strong>Phone:</strong> {activeSettings.phone}</p>
          <p><strong>Email:</strong> {activeSettings.email}</p>
        </div>

        <div className="footer-branches">
          <h4>Our Branches</h4>
          <ul>
            {branchesList.map((branch, idx) => (
              <li key={idx}>{branch}</li>
            ))}
          </ul>
        </div>

        <div className="footer-hours">
          <h4>Working Hours</h4>
          {hoursList.map((hourLine, idx) => (
            <p key={idx}>
              <strong>{hourLine.split(':')[0]}:</strong>
              {hourLine.split(':').slice(1).join(':')}
            </p>
          ))}
          
          <div className="footer-map" style={{ marginTop: 16 }}>
            <iframe 
              src={getMapEmbedUrl(activeSettings.mapEmbedUrl) || getMapEmbedUrl(defaults.mapEmbedUrl)} 
              width="100%" 
              height="110" 
              style={{ border: 0 }} 
              allowFullScreen="" 
              loading="lazy"
              title="Library Location"
            ></iframe>
          </div>
        </div>
      </div>
    </footer>
  );
};
