import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import PublicSiteFooter from './PublicSiteFooter';
import PublicSiteHeader from './PublicSiteHeader';
import PublicImageViewer from './PublicImageViewer';
import usePublicTheme from '../../context/usePublicTheme';

export default function PublicSiteLayout() {
  const { pathname } = useLocation();
  const { theme, toggleTheme } = usePublicTheme();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  return (
    <div className="tj-landing tj-public-page" data-public-theme={theme}>
      <PublicSiteHeader publicTheme={theme} onThemeToggle={toggleTheme} />
      <main className="tj-public-content">
        <Outlet />
      </main>
      <PublicSiteFooter />
      <PublicImageViewer />
    </div>
  );
}
