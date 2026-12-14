import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useApp } from '../../context/AppContext';
import OptimizedImage from '../ui/OptimizedImage';
import {
  LayoutDashboard, Building2, FolderKanban, Users,
  ClipboardList, BarChart3, LogOut, Settings, UserRound, MessageSquareText, X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import logo from '../../assets/TJADERTUPPEN_Logo.jpeg';

const NAV_ITEMS = [
  { to: '/dashboard',   icon: LayoutDashboard, labelKey: 'nav_dashboard'   },
  { to: '/companies',   icon: Building2,        labelKey: 'nav_companies'   },
  { to: '/admin/projects', icon: FolderKanban,  labelKey: 'nav_projects'    },
  { to: '/employees',   icon: Users,            labelKey: 'nav_employees'   },
  { to: '/admin/employee-portal', icon: ClipboardList, labelKey: 'nav_employee_portal' },
  { to: '/work-entry',  icon: ClipboardList,    labelKey: 'nav_work_entry'  },
  { to: '/reports',     icon: BarChart3,        labelKey: 'nav_reports'     },
  { to: '/feedback',    icon: MessageSquareText, labelKey: 'nav_feedback', badge: true },
  { to: '/settings',    icon: Settings,      labelKey: 'nav_settings'    },
];

export default function Sidebar({ mobileOpen, isMobileViewport, closeRef, onClose, collapsed, onExpand, onNavigate, employee }) {
  const { t } = useLanguage();
  const { auth, logout } = useApp();
  const location = useLocation();
  const [unreadFeedbackCount, setUnreadFeedbackCount] = useState(0);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileMenuPosition, setProfileMenuPosition] = useState({ left: 0, bottom: 0 });
  const profileMenuRef = useRef(null);
  const displayName = employee ? (employee.name || employee.role) : (auth.user?.username || t('ui_administrator'));
  const displayEmail = employee ? (employee.email || '') : (auth.user?.email || 'admin@tjadertuppen.se');
  const initials = displayName.slice(0, 2).toUpperCase();

  useEffect(() => {
    if (employee || !auth.isAuthenticated) return undefined;
    let active = true;
    const loadUnreadCount = async () => {
      const { count, error } = await supabase
        .from('feedback')
        .select('id', { count: 'exact', head: true })
        .eq('is_read', false);
      if (!active) return;
      if (error) {
        console.error('Unable to load unread feedback count:', error);
        return;
      }
      setUnreadFeedbackCount(count || 0);
    };
    const refreshUnreadCount = () => loadUnreadCount();
    loadUnreadCount();
    window.addEventListener('feedback-updated', refreshUnreadCount);
    window.addEventListener('focus', refreshUnreadCount);
    const interval = window.setInterval(loadUnreadCount, 60000);
    return () => {
      active = false;
      window.removeEventListener('feedback-updated', refreshUnreadCount);
      window.removeEventListener('focus', refreshUnreadCount);
      window.clearInterval(interval);
    };
  }, [Boolean(employee), auth.isAuthenticated, location.pathname]);

  useEffect(() => {
    if (!profileMenuOpen || (isMobileViewport && !mobileOpen)) return undefined;

    const updateMenuPosition = () => {
      const trigger = profileMenuRef.current?.querySelector('.sidebar-user');
      if (!trigger) return;
      const bounds = trigger.getBoundingClientRect();
      setProfileMenuPosition({
        left: Math.max(12, Math.min(bounds.left, window.innerWidth - 272)),
        bottom: window.innerHeight - bounds.top + 10,
      });
    };
    const closeOnOutsidePointer = event => {
      if (!profileMenuRef.current?.contains(event.target)) setProfileMenuOpen(false);
    };
    const closeOnEscape = event => {
      if (event.key === 'Escape') setProfileMenuOpen(false);
    };
    updateMenuPosition();
    window.addEventListener('resize', updateMenuPosition);
    document.addEventListener('scroll', updateMenuPosition, true);
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      window.removeEventListener('resize', updateMenuPosition);
      document.removeEventListener('scroll', updateMenuPosition, true);
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [profileMenuOpen, isMobileViewport, mobileOpen]);

  useEffect(() => {
    if (isMobileViewport && !mobileOpen) setProfileMenuOpen(false);
  }, [isMobileViewport, mobileOpen]);

  const handleLogout = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setProfileMenuOpen(false);
    if (employee) { employee.onLogout(); return; }
    logout();
    window.location.assign(`${window.location.origin}/login`);
  };

  return (
    <aside
      className={`sidebar${mobileOpen ? ' mobile-open' : ''}${collapsed ? ' collapsed' : ''}`}
      id="admin-sidebar"
      inert={isMobileViewport && !mobileOpen}
      role={mobileOpen ? 'dialog' : undefined}
      aria-modal={mobileOpen || undefined}
      aria-label={mobileOpen ? t('menu') : undefined}
      onClick={collapsed ? onExpand : undefined}
    >
      {mobileOpen && <button type="button" className="sidebar-drawer-close" ref={closeRef}
        aria-label={t('ui_close_navigation')} onClick={() => { setProfileMenuOpen(false); onClose(); }}>
        <X size={20} aria-hidden="true" />
      </button>}
      {/* Logo */}
      <div className="sidebar-logo">
        <OptimizedImage
          src={logo}
          alt="TJÄDERTUPPEN"
          className="sidebar-brand-logo"
          loading="eager"
        />
        <div className="sidebar-logo-text">
          <h2>TJÄDERTUPPEN</h2>
          <span>{t('ui_management_system')}</span>
        </div>
      </div>

      {/* Admin badge */}
      <div className="sidebar-role">
        <span className="sidebar-role-dot" />
        <span className="sidebar-flag" aria-hidden="true"><span /></span>
        <span className="sidebar-role-label">
          {employee?.role || t('ui_administrator')}
        </span>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        <span className="sidebar-section-label">{t('menu')}</span>
        {(employee?.items || NAV_ITEMS).map(({ to, icon: Icon, labelKey, label, badge }) => (
          <NavLink key={to} to={to} title={label || t(labelKey)} onClick={onNavigate}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
            <Icon size={18} className="link-icon" />
            <span className="sidebar-link-label">{label || t(labelKey)}</span>
            {badge && unreadFeedbackCount > 0 && (
              <span className="sidebar-feedback-badge" aria-label={t('feedback_unread_count', [unreadFeedbackCount])}>
                {unreadFeedbackCount > 99 ? '99+' : unreadFeedbackCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User info & Logout */}
      <div className="sidebar-footer">
        <div className="sidebar-profile-menu-wrapper" ref={profileMenuRef}>
          {profileMenuOpen && (
            <div
              className="sidebar-profile-menu"
              role="menu"
              aria-label={t('profile_menu_title')}
              style={{
                left: `${profileMenuPosition.left}px`,
                bottom: `${profileMenuPosition.bottom}px`,
              }}
            >
              <div className="sidebar-profile-menu-header">
                <div className="sidebar-avatar">{employee?.avatarUrl ? <img src={employee.avatarUrl} alt="" /> : initials}</div>
                <div className="sidebar-profile-menu-identity">
                  <p>{displayName}</p>
                  <span>{displayEmail}</span>
                </div>
              </div>
              <div className="sidebar-profile-menu-divider" />
              <Link
                className="sidebar-profile-menu-item"
                to={employee ? "/employee/profile" : "/settings#admin-profile"}
                role="menuitem"
                onClick={() => { setProfileMenuOpen(false); onNavigate(); }}
              >
                <UserRound size={16} />
                <span>{t('profile_menu_profile')}</span>
              </Link>
              {!employee && <Link
                className="sidebar-profile-menu-item"
                to="/settings"
                role="menuitem"
                onClick={() => { setProfileMenuOpen(false); onNavigate(); }}
              >
                <Settings size={16} />
                <span>{t('nav_settings')}</span>
              </Link>}
              <button
                type="button"
                className="sidebar-profile-menu-item is-logout"
                role="menuitem"
                onClick={handleLogout}
              >
                <LogOut size={16} />
                <span>{t('nav_logout')}</span>
              </button>
            </div>
          )}
          <button
            type="button"
            className="sidebar-user"
            aria-haspopup="menu"
            aria-expanded={profileMenuOpen}
            aria-label={employee ? employee.profile : t('profile_menu_open', [displayName])}
            onClick={() => setProfileMenuOpen(open => !open)}
          >
            <div className="sidebar-avatar">{employee?.avatarUrl ? <img src={employee.avatarUrl} alt="" /> : initials}</div>
            <div className="sidebar-user-info">
              <p>{displayName}</p>
              <span>{displayEmail}</span>
            </div>
          </button>
        </div>
      </div>
    </aside>
  );
}
