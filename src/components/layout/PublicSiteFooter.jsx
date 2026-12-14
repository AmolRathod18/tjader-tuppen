import React from 'react';
import { ArrowUp, ArrowUpRight, MapPin, Phone } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import OptimizedImage from '../ui/OptimizedImage';
import logo from '../../assets/TJADERTUPPEN_Logo.jpeg';
import { useLanguage } from '../../context/LanguageContext';

const navigation = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'Projects', to: '/projects' },
  { label: 'Contact', to: '/contact' },
];

export default function PublicSiteFooter() {
  const { tp } = useLanguage();
  const scrollTop = () => window.scrollTo({
    top: 0,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });

  return (
    <footer className="tj-footer" data-header-theme="light" role="contentinfo">
      <div className="tj-footer-inner">
        <div className="tj-footer-main">
          <div className="tj-footer-brand">
            <Link to="/" className="tj-footer-logo">
              <span className="tj-footer-logo-mark"><OptimizedImage src={logo} alt="" width={48} height={48} /></span>
              <strong>TJÄDERTUPPEN<small>Svets &amp; Konsult</small></strong>
            </Link>
            <p>{tp('Professional welding, fabrication and industrial services across Sweden.')}</p>
          </div>
          <nav className="tj-footer-column" aria-label={tp('Footer navigation')}>
            <h2>{tp('Explore')}</h2>
            <ul className="tj-footer-links">
              {navigation.map(({ label, to }) => <li key={to}><NavLink end to={to}>{tp(label)}</NavLink></li>)}
            </ul>
          </nav>
          <div className="tj-footer-column tj-footer-contact">
            <h2>{tp('Get in touch')}</h2>
            <a className="tj-footer-phone" href="tel:+46702862773"><Phone size={17} aria-hidden="true" /> +46 70 286 27 73</a>
            <p className="tj-footer-location"><MapPin size={16} aria-hidden="true" /> {tp('Serving Sweden')}</p>
            <Link className="tj-footer-contact-link" to="/contact">{tp('Contact')} <ArrowUpRight size={14} aria-hidden="true" /></Link>
          </div>
        </div>
        <div className="tj-footer-bottom">
          <small>© {new Date().getFullYear()} Tjädertuppen Svets &amp; Konsult</small>
          <button type="button" onClick={scrollTop}><ArrowUp size={15} aria-hidden="true" /> {tp('Back to top')}</button>
        </div>
      </div>
    </footer>
  );
}
