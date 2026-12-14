import React from 'react';
import { ArrowUpRight, House, LockKeyhole } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import OptimizedImage from '../ui/OptimizedImage';
import logo from '../../assets/TJADERTUPPEN_Logo.jpeg';
import FeedbackWidget from '../feedback/FeedbackWidget';

function isPublicPath(pathname) {
  return ['/', '/about', '/services', '/projects', '/contact'].includes(pathname)
    || pathname.startsWith('/services/') || pathname.startsWith('/projects/');
}

export function PublicNavActions({ inMenu = false, onNavigate, onFeedbackOpen }) {
  const { lang, setLang, t, tp } = useLanguage();
  const { pathname } = useLocation();
  const isLogin = pathname === '/login';
  const actionLabel = tp(isLogin ? 'Back to home' : inMenu ? 'Sign in' : 'Admin login');

  return (
    <div className={inMenu ? 'tj-mobile-actions' : 'public-nav-actions'}>
      {!inMenu && isPublicPath(pathname) && <FeedbackWidget />}
      {inMenu && <span className="tj-menu-language-label">{tp('Language')}</span>}
      <div className="public-nav-languages" role="group" aria-label={t('ui_language_selection')}>
        <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')} aria-pressed={lang === 'en'}>EN</button>
        <button type="button" className={lang === 'sv' ? 'active' : ''} onClick={() => setLang('sv')} aria-pressed={lang === 'sv'}>SV</button>
      </div>
      {inMenu && isPublicPath(pathname) && <FeedbackWidget onOpen={onFeedbackOpen} />}
      <Link
        to={isLogin ? '/' : '/login'}
        className="public-nav-cta"
        aria-label={actionLabel}
        onClick={onNavigate}
      >
        <span className="public-nav-cta-icon" aria-hidden="true">
          {isLogin ? <House size={15} /> : <LockKeyhole size={15} />}
        </span>
        <span className="public-nav-cta-text">{actionLabel}</span>
        {!inMenu && <ArrowUpRight size={15} className="public-nav-cta-arrow" aria-hidden="true" />}
      </Link>
    </div>
  );
}

export default function PublicNavbar({ hideActions = false, onBrandClick } = {}) {
  const { tp } = useLanguage();
  const { pathname } = useLocation();
  return (
    <nav className="public-nav" aria-label={tp('Public navigation')}>
      <Link to="/" className="public-nav-brand" onClick={onBrandClick}>
        <span className="public-nav-mark"><OptimizedImage src={logo} alt="" loading="eager" /></span>
        <span>
          <strong>TJÄDERTUPPEN</strong>
          <small>{pathname === '/login' || isPublicPath(pathname) ? 'Svets & Konsult' : tp('Management System')}</small>
        </span>
      </Link>
      {!hideActions && <PublicNavActions />}
    </nav>
  );
}
