import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../lib/supabase';
import PublicNavbar from '../components/layout/PublicNavbar';
import OptimizedImage from '../components/ui/OptimizedImage';
import logo from '../assets/TJADERTUPPEN_Logo.jpeg';

const recovery = {
  en: {
    invalid: 'Enter a valid email address.', sending: 'Requesting reset link…',
    success: 'If the email belongs to an account, you’ll receive a password reset link.',
    title: 'Forgot password?', instructions: 'Enter the email address for your administrator account.',
    label: 'Email', placeholder: 'Your administrator email', submit: 'Send reset link',
    back: 'Back to sign in', introLabel: 'Password recovery overview', brand: 'Admin portal',
    eyebrow: 'SECURITY', introTitle: 'Reset', introAccent: 'Access',
    intro: 'Request a password reset link using your administrator email.',
    admin: 'Administrator access', secure: 'Secure email reset',
  },
  sv: {
    invalid: 'Ange en giltig e-postadress.', sending: 'Begär återställningslänk…',
    success: 'Om e-postadressen tillhör ett konto får du en länk för att återställa lösenordet.',
    title: 'Glömt lösenordet?', instructions: 'Ange e-postadressen till ditt administratörskonto.',
    label: 'E-post', placeholder: 'Din e-postadress som administratör', submit: 'Skicka återställningslänk',
    back: 'Tillbaka till inloggning', introLabel: 'Översikt för lösenordsåterställning', brand: 'Administratörsportal',
    eyebrow: 'SÄKERHET', introTitle: 'Återställ', introAccent: 'åtkomst',
    intro: 'Begär en återställningslänk med din e-postadress som administratör.',
    admin: 'Administratörsåtkomst', secure: 'Säker återställning via e-post',
  },
};

export default function ForgotPassword() {
  const { lang } = useLanguage();
  const copy = recovery[lang] || recovery.en;
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(copy.invalid);
      return;
    }
    setLoading(true);
    try {
      // Do not disclose account existence or account-specific provider errors.
      await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
    } catch {
      // Keep the public response identical even if delivery cannot be confirmed.
    } finally {
      setSuccess(copy.success);
      setEmail('');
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

          {success && (
            <div className="auth-success" role="status">
              <CheckCircle2 size={16} />
              <span>{success}</span>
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
            <Link to="/login" className="auth-link back-link">
              <ArrowLeft size={15} />
              {copy.back}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
