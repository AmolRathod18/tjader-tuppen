import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, LockKeyhole } from 'lucide-react';
import { createRecoveryClient } from '../lib/supabase';
import { openPasswordRecovery } from '../lib/passwordRecovery';
import { useLanguage } from '../context/LanguageContext';
import PublicNavbar from '../components/layout/PublicNavbar';
import OptimizedImage from '../components/ui/OptimizedImage';
import logo from '../assets/TJADERTUPPEN_Logo.jpeg';

const resetCopy = {
  "en": {
    "missing": "Enter and confirm your new password.",
    "minimum": "Use at least 12 characters.",
    "mismatch": "Passwords do not match.",
    "done": "Password updated. Sign in with your new password.",
    "invalid": "This reset link is invalid or expired. Request a new one.",
    "throttled": "Too many attempts. Wait a while and try again.",
    "failed": "Could not update your password. Try again or request a new link.",
    "overview": "Password reset overview",
    "security": "SECURITY",
    "create": "Create a",
    "newPassword": "New password",
    "secure": "Secure account recovery",
    "brand": "Staff portal",
    "title": "Set a new password",
    "intro": "Choose a strong, unique password for your account.",
    "confirm": "Confirm password",
    "updating": "Updating password…",
    "update": "Update password",
    "verifying": "Verifying reset link…",
    "login": "Back to sign in",
    "request": "Request a new link"
  },
  "sv": {
    "missing": "Ange och bekräfta ditt nya lösenord.",
    "minimum": "Använd minst 12 tecken.",
    "mismatch": "Lösenorden stämmer inte överens.",
    "done": "Lösenordet har ändrats. Logga in med ditt nya lösenord.",
    "invalid": "Länken är ogiltig eller har gått ut. Begär en ny länk.",
    "throttled": "För många försök. Vänta en stund och försök igen.",
    "failed": "Det gick inte att ändra lösenordet. Försök igen eller begär en ny länk.",
    "overview": "Översikt för lösenordsåterställning",
    "security": "SÄKERHET",
    "create": "Skapa ett",
    "newPassword": "Nytt lösenord",
    "secure": "Säker kontoåterställning",
    "brand": "Personalportal",
    "title": "Ange ett nytt lösenord",
    "intro": "Välj ett starkt och unikt lösenord för ditt konto.",
    "confirm": "Bekräfta lösenord",
    "updating": "Ändrar lösenord…",
    "update": "Ändra lösenord",
    "verifying": "Kontrollerar länken…",
    "login": "Tillbaka till inloggning",
    "request": "Begär en ny länk"
  }
};

export default function ResetPassword() {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const copy = resetCopy[lang] || resetCopy.en;
  const recovery = useRef(null);
  const [auth, setAuth] = useState(null);
  const [linkVerified, setLinkVerified] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    recovery.current ||= openPasswordRecovery(window.location, window.history, createRecoveryClient);
    recovery.current.then(recoveryAuth => {
      if (!active) return;
      setAuth(recoveryAuth);
      setLinkVerified(Boolean(recoveryAuth));
      setVerifying(false);
    });
    return () => { active = false; };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!auth || loading || success) return;
    setError('');
    setSuccess('');

    if (!password || !confirmPassword) {
      setError(copy.missing);
      return;
    }

    if (password.length < 12) {
      setError(copy.minimum);
      return;
    }

    if (password !== confirmPassword) {
      setError(copy.mismatch);
      return;
    }

    setLoading(true);

    try {
      const { error: updateError } = await auth.updateUser({ password });

      if (updateError) {
        const message = (updateError.message || '').toLowerCase();
        if (updateError.status === 429 || message.includes('too many requests') || message.includes('rate limit')) {
          throw new Error(copy.throttled);
        }
        throw new Error(copy.failed);
      }

      setAuth(null);
      setSuccess(copy.done);
      // Revoke refresh tokens via the recovery session; do not sign out a different account in this tab.
      void auth.signOut({ scope: 'global' }).catch(() => {});
      setPassword('');
      setConfirmPassword('');

      setTimeout(() => navigate('/login', { replace: true }), 1500);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : copy.failed);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <PublicNavbar />
      <div className="login-container auth-compact-container">
        <section className="login-intro auth-intro-hide-mobile" aria-label={copy.overview}>
          <div className="login-intro-copy">
            <p className="login-eyebrow">TJÄDERTUPPEN / {copy.security}</p>
            <h1>{copy.create}<br /><em>{copy.newPassword}</em></h1>
            <p className="login-intro-description">
              {copy.intro}
            </p>
          </div>
          <div className="login-intro-bottom">
            <div className="login-feature-list">
              <div><CheckCircle2 size={16} /><span>{copy.minimum}</span></div>
              <div><LockKeyhole size={16} /><span>{copy.secure}</span></div>
            </div>
          </div>
        </section>

        <div className="login-card auth-card-compact">
          <div className="login-logo">
            <OptimizedImage src={logo} alt="TJÄDERTUPPEN" className="login-brand-logo" loading="eager" />
            <div className="login-logo-text">
              <h2>TJÄDERTUPPEN</h2>
              <span>{copy.brand}</span>
            </div>
          </div>

          <div className="login-title">
            <h1>{copy.title}</h1>
            <p>{copy.intro}</p>
          </div>

          {(error || (!verifying && !linkVerified)) && (
            <div className="login-error" role="alert">
              <AlertCircle size={16} />
              <span>{error || copy.invalid}</span>
            </div>
          )}

          {success && (
            <div className="auth-success" role="status">
              <CheckCircle2 size={16} />
              <span>{success}</span>
            </div>
          )}

          {auth && !success && (
            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="new-password">{copy.newPassword}</label>
                <div className="input-wrapper">
                  <LockKeyhole size={18} className="input-icon" />
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder={copy.newPassword}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={loading}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="confirm-password">{copy.confirm}</label>
                <div className="input-wrapper">
                  <LockKeyhole size={18} className="input-icon" />
                  <input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder={copy.confirm}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    disabled={loading}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-full login-submit" disabled={loading}>
                {loading ? copy.updating : copy.update}
              </button>
            </form>
          )}

          {verifying && !error && (
            <div className="auth-inline-state">
              <div className="spinner" />
              <span>{copy.verifying}</span>
            </div>
          )}

          <div className="auth-actions-row">
            {!verifying && !linkVerified && <Link to="/forgot-password" className="auth-link">{copy.request}</Link>}
            <Link to="/login" className="auth-link back-link">
              <ArrowLeft size={15} />
              {copy.login}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
