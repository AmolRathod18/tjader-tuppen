import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../lib/supabase';
import { requestPasswordRecovery } from '../lib/passwordRecovery';
import PublicNavbar from '../components/layout/PublicNavbar';
import OptimizedImage from '../components/ui/OptimizedImage';
import logo from '../assets/TJADERTUPPEN_Logo.jpeg';

const recovery = {
  en: {
    invalid: 'Enter a valid email address.', sending: 'Requesting reset link…',
    notice: 'If this address can receive a reset email, check your inbox and spam folder. If nothing arrives, contact the site administrator.',
    offline: 'Could not connect. Check your connection and try again.',
    title: 'Forgot password?', instructions: 'Enter the email address you use to sign in.',
    label: 'Email', placeholder: 'Your sign-in email', submit: 'Send reset link',
    back: 'Back to sign in', introLabel: 'Password recovery overview', brand: 'Staff portal',
    eyebrow: 'SECURITY', introTitle: 'Reset', introAccent: 'Access',
    intro: 'Request a password reset link using your sign-in email.',
    admin: 'Staff access', secure: 'Secure email reset',
  },
  sv: {
    invalid: 'Ange en giltig e-postadress.', sending: 'Begär återställningslänk…',
    notice: 'Om återställningsmejl kan skickas till adressen, kontrollera inkorgen och skräpposten. Kontakta administratören om inget mejl kommer.',
    offline: 'Det gick inte att ansluta. Kontrollera din anslutning och försök igen.',
    title: 'Glömt lösenordet?', instructions: 'Ange e-postadressen du använder för att logga in.',
    label: 'E-post', placeholder: 'Din e-postadress för inloggning', submit: 'Skicka återställningslänk',
    back: 'Tillbaka till inloggning', introLabel: 'Översikt för lösenordsåterställning', brand: 'Personalportal',
    eyebrow: 'SÄKERHET', introTitle: 'Återställ', introAccent: 'åtkomst',
    intro: 'Begär en återställningslänk med din e-postadress för inloggning.',
    admin: 'Personalåtkomst', secure: 'Säker återställning via e-post',
  },
};

export default function ForgotPassword() {
  const { lang } = useLanguage();
  const copy = recovery[lang] || recovery.en;
  const [searchParams] = useSearchParams();
  const backToLogin = searchParams.get('role') === 'employee' ? '/login?role=employee' : '/login';
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(copy.invalid);
      return;
    }
    setLoading(true);
    try {
      const state = await requestPasswordRecovery(supabase.auth, trimmedEmail, window.location.origin);
      if (state === 'offline') setError(copy.offline);
      else setNotice(copy.notice);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <PublicNavbar />
      <div className="login-container auth-compact-container">
        <section className="login-intro auth-intro-hide-mobile" aria-label={copy.introLabel}>
          <div className="login-intro-copy">
            <p className="login-eyebrow">TJÄDERTUPPEN / {copy.eyebrow}</p>
            <h1>{copy.introTitle}<br /><em>{copy.introAccent}</em></h1>
            <p className="login-intro-description">
              {copy.intro}
            </p>
          </div>
          <div className="login-intro-bottom">
            <div className="login-feature-list">
              <div><ShieldCheck size={16} /><span>{copy.admin}</span></div>
              <div><CheckCircle2 size={16} /><span>{copy.secure}</span></div>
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
            <p>{copy.instructions}</p>
          </div>

          {error && (
            <div className="login-error" role="alert">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="auth-inline-state" role="status">
              <Mail size={16} aria-hidden="true" />
              <span>{notice}</span>
            </div>
          )}

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="forgot-email">{copy.label}</label>
              <div className="input-wrapper">
                <Mail size={18} className="input-icon" />
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  placeholder={copy.placeholder}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-full login-submit" disabled={loading}>
              {loading ? copy.sending : copy.submit}
            </button>
          </form>

          <div className="auth-actions-row">
            <Link to={backToLogin} className="auth-link back-link">
              <ArrowLeft size={15} />
              {copy.back}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
