import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, Volume2, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { publicSeo } from '../config/siteSeo';
import { publicServices } from '../config/publicCatalog';
import { useLanguage } from '../context/LanguageContext';
import { detectKevTopic, kevReply, kevAiReply } from '../lib/kevChat';
import './KevChat.css';

const copy = {
  en: {
    open: 'Chat with Kev', sub: 'Tjädertuppen website assistant', close: 'Close Kev', ask: 'Ask Kev a question',
    placeholder: 'Type your question…', send: 'Send', read: 'Read the reply aloud', thinking: 'Kev is thinking…',
    active: 'Conversational AI is on', opt: 'Enable AI for general questions and follow-ups',
    note: 'With AI on, your question and up to two recent chat turns go to OpenAI. Don’t include personal or confidential information.',
    offline: 'AI is unavailable right now. Kev answered from the site’s built-in information.',
    chips: ['What services do you offer?', 'Do you weld on-site?', 'How do I get a quote?'],
  },
  sv: {
    open: 'Chatta med Kev', sub: 'Tjädertuppens webbassistent', close: 'Stäng Kev', ask: 'Ställ en fråga till Kev',
    placeholder: 'Skriv din fråga…', send: 'Skicka', read: 'Läs upp svaret', thinking: 'Kev tänker…',
    active: 'AI-chatten är på', opt: 'Aktivera AI för allmänna frågor och följdfrågor',
    note: 'När AI är på skickas din fråga och upp till två tidigare frågor och svar till OpenAI. Dela inga personuppgifter eller känsliga uppgifter.',
    offline: 'AI är inte tillgänglig just nu. Kev svarade utifrån webbplatsens information.',
    chips: ['Vilka tjänster erbjuder ni?', 'Svetsar ni på plats?', 'Hur får jag en offert?'],
  },
};

function KevPanel() {
  const { lang, tp } = useLanguage();
  const c = copy[lang];
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [useAi, setUseAi] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [offline, setOffline] = useState(false);
  const [voice, setVoice] = useState(null);
  const aiHistory = useRef([]);
  const launcher = useRef(null);
  const input = useRef(null);
  const log = useRef(null);
  const lastBot = messages.findLast(message => message.role === 'kev') ?? kevReply('greeting', lang, publicServices, tp);

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const controller = new AbortController();
    fetch('/api/kev-chat', { signal: controller.signal, headers: { Accept: 'application/json' } })
      .then(r => r.ok && r.headers.get('content-type')?.includes('application/json') ? r.json() : null)
      .then(value => setConfigured(value?.enabled === true))
      .catch(() => {});
    return () => controller.abort();
  }, [open]);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [open, messages, busy]);

  useEffect(() => {
    if (!open || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    const synth = window.speechSynthesis;
    function updateVoice() {
      const voices = synth.getVoices();
      setVoice(voices.find(candidate => candidate.localService && candidate.lang.toLowerCase().startsWith(lang)) ?? null);
    }
    updateVoice();
    synth.addEventListener('voiceschanged', updateVoice);
    return () => {
      synth.removeEventListener('voiceschanged', updateVoice);
      synth.cancel();
    };
  }, [open, lang]);

  function close() {
    setOpen(false);
    launcher.current?.focus();
  }

  async function send(text) {
    const value = text.trim();
    if (!value || busy) return;
    setQuestion('');
    setOffline(false);
    setMessages(items => [...items.slice(-19), { role: 'visitor', text: value }]);
    const directTopic = detectKevTopic(value);
    const previousTopic = messages.findLast(message => message.role === 'kev' && !['greeting', 'thanks', 'unknown', 'clarify', 'clarifySubject'].includes(message.topic))?.topic;
    const topic = directTopic === 'unknown' ? detectKevTopic(value, previousTopic) : directTopic;
    const details = directTopic === 'unknown' && topic !== 'unknown';
    let reply = kevReply(topic, lang, publicServices, tp, { details });
    if (configured && useAi) {
      setBusy(true);
      try {
        const response = await fetch('/api/kev-chat', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: value, lang, history: aiHistory.current }), signal: AbortSignal.timeout(11500),
        });
        if (!response.ok) throw new Error('Unavailable');
        const answer = kevAiReply(await response.json(), lang);
        if (!answer) throw new Error('Invalid answer');
        reply = answer;
        aiHistory.current = [...aiHistory.current, { question: value, answer: answer.text.slice(0, 600) }].slice(-2);
      } catch {
        setOffline(true);
      } finally { setBusy(false); }
    }
    setMessages(items => [...items, { ...reply, role: 'kev', topic }]);
    window.requestAnimationFrame(() => input.current?.focus());
  }


  function speak() {
    if (!voice) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(lastBot.text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="tj-kev-chat">
      {open && <section className="tj-kev-panel" id="tj-kev-panel" aria-labelledby="tj-kev-title"
        onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } }}>
        <header className="tj-kev-heading">
          <span className="tj-kev-avatar"><Bot size={21} aria-hidden="true" /></span>
          <div><strong id="tj-kev-title">Kev</strong><small>{c.sub}</small></div>
          {voice && <button className="tj-kev-icon" type="button" aria-label={c.read} title={c.read} onClick={speak}><Volume2 size={18} aria-hidden="true" /></button>}
          <button className="tj-kev-icon" type="button" aria-label={c.close} title={c.close} onClick={close}><X size={19} aria-hidden="true" /></button>
        </header>
        <div className="tj-kev-log" ref={log} role="log" aria-live="polite" aria-relevant="additions">
          <p className="tj-kev-bubble">{kevReply('greeting', lang, publicServices, tp).text}</p>
          {messages.map((reply, index) => (
            <div key={index} className={'tj-kev-bubble' + (reply.role === 'visitor' ? ' is-visitor' : '')}>
              <p>{reply.text}</p>
              {reply.href && (reply.href.startsWith('/') ? <Link to={reply.href} onClick={close}>{reply.label}</Link>
                : <a href={reply.href} target="_blank" rel="noopener noreferrer">{reply.label}</a>)}
            </div>
          ))}
          {busy && <small>{c.thinking}</small>}
          {offline && <small>{c.offline}</small>}
        </div>
        {!messages.length && <div className="tj-kev-chips">{c.chips.map(chip => <button key={chip} type="button" onClick={() => send(chip)}>{chip}</button>)}</div>}
        {configured && <div className="tj-kev-ai"><label><input type="checkbox" checked={useAi} disabled={busy} onChange={event => { aiHistory.current = []; setUseAi(event.target.checked); }} /> {useAi ? c.active : c.opt}</label><small>{c.note}</small></div>}
        <form className="tj-kev-composer" onSubmit={event => { event.preventDefault(); send(question); }}>
          <input ref={input} type="text" aria-label={c.ask} value={question} onChange={event => setQuestion(event.target.value)}
            placeholder={c.placeholder} maxLength={380} autoComplete="off" />
          <button type="submit" aria-label={c.send} title={c.send} disabled={busy || !question.trim()}><Send size={17} aria-hidden="true" /></button>
        </form>
      </section>}
      <button ref={launcher} className="tj-kev-launcher" type="button" aria-label={open ? c.close : c.open}
        aria-expanded={open} aria-controls={open ? 'tj-kev-panel' : undefined} onClick={() => open ? close() : setOpen(true)}>
        {open ? <X size={20} aria-hidden="true" /> : <Bot size={22} aria-hidden="true" />} <span>Kev</span>
      </button>
    </div>
  );
}

export default function KevChat() {
  const { pathname } = useLocation();
  return publicSeo.has(pathname.replace(/\/+$/, '') || '/') ? <KevPanel /> : null;
}
