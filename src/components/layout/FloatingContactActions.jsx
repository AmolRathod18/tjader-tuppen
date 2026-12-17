import React from 'react';
import FeedbackWidget from '../feedback/FeedbackWidget';
import { companyWhatsApp } from '../../lib/kevChat';
import { useLanguage } from '../../context/LanguageContext';

export default function FloatingContactActions({ style }) {
  const { tp } = useLanguage();
  return (
    <div className="tj-floating-contact" style={style} role="group" aria-label={tp('Contact options')}>
      <a
        className="tj-whatsapp-link"
        href={companyWhatsApp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={tp('Chat on WhatsApp')}
        title={tp('Chat on WhatsApp')}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20.8 11.7a8.8 8.8 0 0 1-12.9 7.8L3 21l1.4-4.7A8.8 8.8 0 1 1 20.8 11.7Z" />
          <path d="M8.1 8c.3-.4.9-.5 1.2-.1l1 1.6c.2.3.1.6-.1.8l-.6.6c.6 1.3 1.5 2.2 2.9 2.8l.6-.7c.2-.2.5-.3.8-.1l1.6.9c.5.3.4.9.1 1.2-.6.7-1.6.9-2.7.6-2.8-.8-4.9-2.9-5.6-5.5-.2-.8.1-1.6.8-2.1Z" fill="currentColor" stroke="none" />
        </svg>
      </a>
      <FeedbackWidget />
    </div>
  );
}
