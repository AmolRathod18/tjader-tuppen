import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import Footer from './Footer';

export default function Layout({ children, employee }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(
    () => window.matchMedia('(max-width: 768px)').matches
  );
  const menuTrigger = useRef(null);
  const drawerClose = useRef(null);
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.querySelector('.page-content')?.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 768px)');
    const updateViewport = event => {
      setIsMobileViewport(event.matches);
      setMobileNavOpen(false);
      setSidebarCollapsed(false);
    };
    mediaQuery.addEventListener('change', updateViewport);
    return () => mediaQuery.removeEventListener('change', updateViewport);
  }, []);

  useEffect(() => {
    const closeOnHistoryNavigation = () => setMobileNavOpen(false);
    window.addEventListener('popstate', closeOnHistoryNavigation);
    return () => window.removeEventListener('popstate', closeOnHistoryNavigation);
  }, []);

  useEffect(() => {
    if (isMobileViewport) return undefined;

    const collapseOnOutsideClick = event => {
      if (event.target instanceof Element &&
        !event.target.closest('#admin-sidebar, .mobile-menu-button')) {
        setSidebarCollapsed(true);
      }
    };
    document.addEventListener('pointerdown', collapseOnOutsideClick);
    return () => document.removeEventListener('pointerdown', collapseOnOutsideClick);
  }, [isMobileViewport]);

  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    drawerClose.current?.focus({ preventScroll: true });
    const closeOnEscape = event => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      setMobileNavOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      if (window.matchMedia('(max-width: 768px)').matches) {
        requestAnimationFrame(() => menuTrigger.current?.focus({ preventScroll: true }));
      }
    };
  }, [mobileNavOpen]);

  const handleMenuToggle = () => {
    if (isMobileViewport) {
      setMobileNavOpen(open => !open);
      return;
    }
    setSidebarCollapsed(collapsed => !collapsed);
  };

  return (
    <div className={`app-layout${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
      <Sidebar
        employee={employee}
        mobileOpen={mobileNavOpen}
        isMobileViewport={isMobileViewport}
        closeRef={drawerClose}
        onClose={() => setMobileNavOpen(false)}
        collapsed={sidebarCollapsed && !isMobileViewport}
        onExpand={() => setSidebarCollapsed(false)}
        onNavigate={() => setMobileNavOpen(false)}
      />
      {mobileNavOpen && (
        <button
          className="mobile-nav-backdrop"
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      <div className="main-content" inert={mobileNavOpen}>
        <Header
          employee={employee}
          menuTrigger={menuTrigger}
          menuExpanded={isMobileViewport ? mobileNavOpen : !sidebarCollapsed}
          onMenuToggle={handleMenuToggle}
        />
        <main className="page-content animate-in">
          {children}
        </main>
        <Footer />
      </div>
    </div>
  );
}
