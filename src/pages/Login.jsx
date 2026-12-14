import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../lib/supabase';
import { LockKeyhole, ArrowRight, CheckCircle2, Clock3, Eye, EyeOff, ShieldCheck, UserRound } from 'lucide-react';
import logo from '../assets/TJADERTUPPEN_Logo.jpeg';
import PublicNavbar from '../components/layout/PublicNavbar';
import { landingMedia } from '../config/landingMedia';
import OptimizedImage from '../components/ui/OptimizedImage';
import { signInForRole } from '../lib/roleSignIn';
import './LoginRoles.css';

const roleCopy = {
  en: {
    as: 'Sign in as', admin: 'Admin', employee: 'Employee',
    title: 'Sign in', intro: 'Choose your role to access your workspace.',
    submit: 'Sign in', forgot: 'Forgot password?', email: 'Enter a valid email address.',
    password: 'Enter your password.', show: 'Show password', hide: 'Hide password',
    failed: 'Unable to sign in for this role. Check your email, password and selected role.',
    reset: 'If the account is eligible, a reset link will be sent to that email.',
  },
  sv: {
    as: 'Logga in som', admin: 'Admin', employee: 'Anställd',
    title: 'Logga in', intro: 'Välj din roll för att öppna din arbetsyta.',
    submit: 'Logga in', forgot: 'Glömt lösenordet?', email: 'Ange en giltig e-postadress.',
    password: 'Ange ditt lösenord.', show: 'Visa lösenord', hide: 'Dölj lösenord',
    failed: 'Det gick inte att logga in för den valda rollen. Kontrollera e-postadress, lösenord och roll.',
    reset: 'Om kontot kan återställas skickas en återställningslänk till e-postadressen.',
  },
};

export default function Login() {
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const role = searchParams.get('role') === 'employee' ? 'employee' : 'admin';
  const copy = roleCopy[lang] || roleCopy.en;
  const [notice, setNotice] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const changeRole = (next) => {
    setPassword('');
    setShowPassword(false);
    setError('');
    setNotice('');
    setSearchParams(next === 'employee' ? { role: 'employee' } : {}, { replace: true });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) { setError(copy.email); return; }
    if (!password) { setError(copy.password); return; }

    setLoading(true);
    try {
      const destination = await signInForRole(supabase, { email: address, password }, role);
      navigate(destination, { replace: true });
    } catch {
      setError(copy.failed);
    } finally {
      setLoading(false);
    }
  };

  const requestEmployeeReset = async () => {
    setError('');
    setNotice('');
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) { setError(copy.email); return; }
    setLoading(true);
    try {
      await supabase.auth.resetPasswordForEmail(address, { redirectTo: `${window.location.origin}/employee/setup` });
    } catch {
      // Keep the message identical whether or not an email can be sent.
    } finally {
      setNotice(copy.reset);
      setLoading(false);
    }
  };

  return (
    <div className="login-page login-page--shared">
      <PublicNavbar />
      <div className="login-container">
        <section className="login-intro" aria-label={t('login_overview_label')}>
        <OptimizedImage
          className="login-intro-photo"
          src={landingMedia.company.worker}
          alt=""
          aria-hidden="true"
          loading="eager"
          fetchPriority="high"
          sizes="(max-width: 800px) 100vw, 50vw"
        />
        <div className="login-intro-copy">
            <p className="login-eyebrow">TJÄDERTUPPEN / 2026</p>
            <h1>{t('login_intro_title')}<br /><em>{t('login_intro_emphasis')}</em></h1>
            <p className="login-intro-description">{t('login_intro_description')}</p>
          </div>
          <div className="login-intro-bottom">
            <div className="login-feature-list">
              <div><CheckCircle2 size={16} /><span>{t('login_feature_projects')}</span></div>
              <div><Clock3 size={16} /><span>{t('login_feature_time')}</span></div>
            </div>
          </div>
        </section>

        <div className="login-card">
          <div className="login-logo">
            <OptimizedImage src={logo} alt="TJÄDERTUPPEN" className="login-brand-logo" loading="eager" />
            <div className="login-logo-text">
              <h2>TJÄDERTUPPEN</h2>
              <span>{t('login_system')}</span>
            </div>
          </div>

          <div className="login-title">
            <h1>{copy.title}</h1>
            <p>{copy.intro}</p>
          </div>

          <fieldset className="login-role-picker" disabled={loading}>
            <legend>{copy.as}</legend>
            <div className="login-role-options">
              <label className="login-role-option">
                <input type="radio" name="login-role" value="admin" checked={role === 'admin'} onChange={() => changeRole('admin')} />
                <ShieldCheck size={16} aria-hidden="true" /> {copy.admin}
              </label>
              <label className="login-role-option">
                <input type="radio" name="login-role" value="employee" checked={role === 'employee'} onChange={() => changeRole('employee')} />
                <UserRound size={16} aria-hidden="true" /> {copy.employee}
              </label>
            </div>
          </fieldset>

          <form onSubmit={handleSubmit} className="login-form" noValidate>
            <div className="form-group">
              <label htmlFor="email">{t('lbl_email')}</label>
              <div className="input-wrapper">
                <UserRound size={18} className="input-icon" />
                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  placeholder={t('login_ph_username')}
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">{t('lbl_password')}</label>
              <div className="input-wrapper password-input-wrapper">
                <LockKeyhole size={18} className="input-icon" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder={t('login_ph_password')}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  aria-label={showPassword ? copy.hide : copy.show}
                  onClick={() => setShowPassword(prev => !prev)}
                  tabIndex={0}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="auth-actions-row auth-actions-space-between">
              {role === 'employee' ? (
                <button type="button" className="auth-link login-inline-reset" onClick={requestEmployeeReset} disabled={loading}>{copy.forgot}</button>
              ) : (
                <Link to="/forgot-password" className="auth-link">{copy.forgot}</Link>
              )}
            </div>

            <button type="submit" className="btn btn-primary btn-full login-submit" disabled={loading} aria-busy={loading}>
              <span>{copy.submit}</span>
              {loading ? <span className="spinner" aria-hidden="true" /> : <ArrowRight size={17} aria-hidden="true" />}
            </button>
          </form>

          <div className="login-feedback">
            <p className="login-feedback-sizer" aria-hidden="true"><span>{copy.failed}</span><span>{copy.reset}</span></p>
            <p className="login-feedback-error" role="alert">{error}</p>
            <p role="status">{notice || (loading ? t('login_signing_in') : '')}</p>
          </div>

          <div className="login-footer">
            <p>{t('login_footer')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}