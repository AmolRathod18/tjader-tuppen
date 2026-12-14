import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { CalendarCheck, ClipboardList, Clock, FolderKanban, LayoutDashboard, Plus, UserRound } from 'lucide-react';
import Layout from '../components/layout/Layout';
import { EmployeePhoto, EmployeePhotoUpload, useEmployeePhoto } from '../components/ui/EmployeePhoto';
import { StatCard } from '../components/ui/Components';
import { supabase } from '../lib/supabase';
import { EMPLOYEE_LOGIN_URL, readEmployeeAccess } from '../lib/roleSignIn';
import { useLanguage } from '../context/LanguageContext';
import { stockholmDate } from '../utils/isoWeek';
import { calculateShiftHours } from '../utils/workHours';
import './EmployeePortal.css';

const words = {
  en: {
    employeeRole: 'Employee', profile: 'My profile', profileHelp: 'Your account details. Ask your admin if anything needs updating.',
    projectsHelp: 'Only active projects assigned to you are shown here.', viewProjects: 'View projects', activeAccount: 'Employee access active',
    employeeName: 'Name', workPanel: 'Daily work entry', activity: 'Recent activity',
    projectChanges: 'Unsaved project changes',
    projectsSaved: 'Project access saved. The employee will see the updated list in Log work.',
    projectsAssigned: count => count === 1 ? '1 active project assigned' : `${count} active projects assigned`,
    workspace: 'Employee workspace', overview: 'Overview', dashboardTitle: 'Employee dashboard', logWork: 'Log work', workHistory: 'Work history',
    greeting: 'Welcome', bannerHelp: 'Log your shift and see what your admin has reviewed.', assigned: 'Assigned projects',
    logHelp: 'Add your hours and notes for admin review.', historyHelp: 'See your recorded work and entries waiting for review.', viewHistory: 'View work history', statusHeading: 'Submission status',
    recorded: 'Recorded work', older: 'Show older entries', historyError: 'Could not load work history. Try again.',
    portal: 'Employee portal', admin: 'Employee submissions', home: 'Company website', login: 'Employee sign in',
    logout: 'Sign out', email: 'Work email', password: 'Password', newPassword: 'New password', confirm: 'Confirm password',
    setup: 'Set up your employee account', setupHint: 'Open the one-time link your administrator provided to set your password.',
    savePassword: 'Save password', badPassword: 'Use at least 12 characters and enter the same password twice.',
    noAccess: 'Employee access could not be verified. Ask your administrator to check that your account is active.',
    loading: 'Loading…', saving: 'Saving…', retry: 'Try again', refresh: 'Refresh', welcome: 'My daily work',
    intro: 'Submit your own work entries. An admin reviews them before they enter company reports.',
    newEntry: 'Submit daily work', revise: 'Revise and resubmit', pending: 'Awaiting review', returned: 'Returned for changes',
    approved: 'Approved', all: 'All', project: 'Project', selectProject: 'Choose a project', workDate: 'Work date',
    start: 'Start time', end: 'End time', description: 'Work description', shift: 'Shift duration',
    travel: 'Travel (optional)', km: 'Distance (km)', travelHours: 'Travel time (h)', from: 'From', to: 'To',
    employeeNote: 'Message to admin (optional)', adminNote: 'Message to employee', submit: 'Send for review',
    cancel: 'Cancel', history: 'Recent work', noEntries: 'No submissions to show.', noProjects: 'Ask your admin to assign a project before submitting.',
    sent: 'Sent for review. It is not in the company report yet.', review: 'Review', approve: 'Approve and add to work records',
    return: 'Return with feedback', requireNote: 'Add a message explaining what the employee should change.',
    reviewed: 'Review saved.', noteRequired: 'Required when returning an entry.', submitted: 'Sent for review',
    settings: 'Employee access and projects', manage: 'Register the employee in Employees first, then assign projects and create their employee login.',
    employee: 'Employee', selectEmployee: 'Choose an employee', assign: 'Save project access', projectAccessLabel: 'Project access', noActiveProjects: 'No active projects.',
    invite: 'Create employee login', inviteShare: 'Give these credentials to this employee privately. They must change the temporary password on first sign-in.',
    inviteTitle: 'Employee login for', noEmail: 'Add an email to the existing employee record first.', tempPassword: 'Temporary password',
    copy: 'Copy credentials', copied: 'Copied.', linked: 'Login active', notLinked: 'No login yet', pendingLink: 'Pending account setup',
    disable: 'Disable access', enable: 'Enable access', portalDisabled: 'Access disabled', portalEnabled: 'Access enabled',
    saved: 'Saved.', staffList: 'Employees', queue: 'Review queue', recent: 'Recent submissions; awaiting review appears first.',
    normal: 'Normal hours (blank = calculated)', normalOt: 'Normal overtime', weekendOt: 'Weekend overtime (blank = calculated)',
    realWork: 'Approved entries appear in the existing Work Entry and Reports screens.',
    config: 'Employee portal not available. Check the deployment or try again.',
  },
  sv: {
    employeeRole: 'Anställd', profile: 'Min profil', profileHelp: 'Dina kontouppgifter. Be din administratör om något behöver ändras.',
    projectsHelp: 'Här visas bara aktiva projekt som har tilldelats dig.', viewProjects: 'Visa projekt', activeAccount: 'Personalåtkomst aktiv',
    employeeName: 'Namn', workPanel: 'Daglig arbetsrapport', activity: 'Senaste aktivitet',
    projectChanges: 'Osparade projektändringar',
    projectsSaved: 'Projektåtkomsten har sparats. Den anställda ser den uppdaterade listan under Rapportera arbete.',
    projectsAssigned: count => count === 1 ? '1 aktivt projekt tilldelat' : `${count} aktiva projekt tilldelade`,
    projectAccessLabel: 'Projektåtkomst',
    workspace: 'Personalyta', overview: 'Översikt', dashboardTitle: 'Min arbetsöversikt', logWork: 'Rapportera arbete', workHistory: 'Arbetshistorik',
    greeting: 'Välkommen', bannerHelp: 'Rapportera ditt pass och se vad administratören har granskat.', assigned: 'Tilldelade projekt',
    logHelp: 'Ange dina timmar och anteckningar för granskning.', historyHelp: 'Se dina senaste arbetsposter och administratörens återkoppling.', viewHistory: 'Visa arbetshistorik', statusHeading: 'Status för arbetsposter',
    recorded: 'Registrerat arbete', older: 'Visa äldre poster', historyError: 'Det gick inte att läsa in arbetshistoriken. Försök igen.',
    portal: 'Personalportal', admin: 'Inskickade arbetsposter', home: 'Företagets webbplats', login: 'Logga in som anställd',
    logout: 'Logga ut', email: 'E-postadress', password: 'Lösenord', newPassword: 'Nytt lösenord', confirm: 'Bekräfta lösenord',
    setup: 'Ställ in ditt personalkonto', setupHint: 'Öppna engångslänken från din administratör för att välja ett lösenord.',
    savePassword: 'Spara lösenord', badPassword: 'Använd minst 12 tecken och ange samma lösenord två gånger.',
    noAccess: 'Din åtkomst kunde inte verifieras. Be din administratör kontrollera att kontot är aktivt.',
    loading: 'Läser in…', saving: 'Sparar…', retry: 'Försök igen', refresh: 'Uppdatera', welcome: 'Mitt dagliga arbete',
    intro: 'Skicka in egna arbetsposter. En administratör granskar dem innan de ingår i företagets rapporter.',
    newEntry: 'Rapportera dagens arbete', revise: 'Rätta och skicka igen', pending: 'Väntar på granskning', returned: 'Returnerad för rättning',
    approved: 'Godkänd', all: 'Alla', project: 'Projekt', selectProject: 'Välj ett projekt', workDate: 'Arbetsdatum',
    start: 'Starttid', end: 'Sluttid', description: 'Arbetsbeskrivning', shift: 'Passlängd',
    travel: 'Resa (valfritt)', km: 'Körsträcka (km)', travelHours: 'Restid (h)', from: 'Från', to: 'Till',
    employeeNote: 'Meddelande till administratören (valfritt)', adminNote: 'Meddelande till den anställda', submit: 'Skicka för granskning',
    cancel: 'Avbryt', history: 'Mina senaste arbetsposter', noEntries: 'Inga arbetsposter att visa.', noProjects: 'Be administratören tilldela ett projekt innan du rapporterar.',
    sent: 'Skickad för granskning. Posten ingår ännu inte i företagets rapporter.', review: 'Granska', approve: 'Godkänn och lägg till i arbetsloggen',
    return: 'Returnera med kommentar', requireNote: 'Skriv vad den anställda behöver rätta.',
    reviewed: 'Granskningen har sparats.', noteRequired: 'Obligatoriskt när en post returneras.', submitted: 'Skickad för granskning',
    settings: 'Personalåtkomst och projekt', manage: 'Registrera först personen under Anställda. Tilldela sedan projekt och skapa en inloggning.',
    employee: 'Anställd', selectEmployee: 'Välj en anställd', assign: 'Spara projektåtkomst', noActiveProjects: 'Inga aktiva projekt.',
    invite: 'Skapa inloggning', inviteShare: 'Ge uppgifterna privat till den anställda. Det tillfälliga lösenordet måste bytas vid första inloggningen.',
    inviteTitle: 'Inloggning för', noEmail: 'Lägg först till en e-postadress i personalregistret.', tempPassword: 'Tillfälligt lösenord',
    copy: 'Kopiera inloggningsuppgifter', copied: 'Kopierat.', linked: 'Inloggning aktiv', notLinked: 'Ingen inloggning ännu', pendingLink: 'Kontot förbereds',
    disable: 'Inaktivera åtkomst', enable: 'Aktivera åtkomst', portalDisabled: 'Åtkomst inaktiverad', portalEnabled: 'Åtkomst aktiverad',
    saved: 'Sparat.', staffList: 'Anställda', queue: 'Granskningskö', recent: 'Senaste arbetsposterna. Poster som väntar på granskning visas först.',
    normal: 'Ordinarie tid (tomt = beräknas)', normalOt: 'Ordinarie övertid', weekendOt: 'Helgövertid (tomt = beräknas)',
    realWork: 'Godkända poster visas i den befintliga arbetsloggen och i Rapporter.',
    config: 'Personalportalen är inte tillgänglig. Kontrollera installationen eller försök igen.',
  },
};

function usePortalCopy() {
  const { lang } = useLanguage();
  return words[lang] || words.en;
}

async function rpc(name, parameters) {
  const { error, data } = await supabase.rpc(name, parameters);
  if (error) throw error;
  return data;
}

const employeeAccess = () => readEmployeeAccess(supabase);

function usePortalData(name, active, fallback, read = rpc) {
  const [state, setState] = useState({ owner: null, data: null, error: '', loading: true });
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion(value => value + 1), []);
  useEffect(() => {
    if (!active) return;
    let current = true;
    setState(previous => ({ owner: active, data: previous.owner === active ? previous.data : null, error: '', loading: true }));
    read(name).then(data => {
      if (current) setState({ owner: active, data, error: '', loading: false });
    }).catch(() => {
      if (current) setState({ owner: active, data: null, error: fallback, loading: false });
    });
    return () => { current = false; };
  }, [name, active, fallback, version, read]);
  return state.owner === active
    ? { ...state, refresh }
    : { data: null, error: '', loading: true, refresh };
}

function useSession() {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, value) => setSession(value));
    return () => subscription.unsubscribe();
  }, []);
  return session;
}

function useAction() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const run = async (action, fallback) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (err) {
      setError(typeof fallback === 'function' ? fallback(err) : fallback || err?.message || 'Request failed.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  };
  return { run, busy, error, setError, notice, setNotice };
}

function Messages({ state }) {
  return <>
    {state.error && <p className="portal-error" role="alert">{state.error}</p>}
    {state.notice && <p className="portal-notice" role="status">{state.notice}</p>}
  </>;
}

function Shell({ children, signedIn = false }) {
  const copy = usePortalCopy();
  const { lang, setLang } = useLanguage();
  const navigate = useNavigate();
  const action = useAction();
  return <div className="portal-shell">
    <header className="portal-top">
      <Link to="/" className="portal-brand"><strong>TJÄDERTUPPEN</strong><small>{copy.portal}</small></Link>
      <div className="portal-actions">
        <button type="button" className="btn btn-ghost btn-sm" aria-pressed={lang === 'sv'} onClick={() => setLang('sv')}>SV</button>
        <button type="button" className="btn btn-ghost btn-sm" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
        {signedIn && <button type="button" className="btn btn-outline btn-sm" disabled={action.busy}
          onClick={() => action.run(async () => {
            const { error } = await supabase.auth.signOut({ scope: 'local' });
            if (error) throw error;
            navigate(EMPLOYEE_LOGIN_URL, { replace: true });
          }, copy.config)}>{copy.logout}</button>}
      </div>
    </header>
    <main className="portal-main"><Messages state={action} />{children}</main>
  </div>;
}

export function EmployeeSetup() {
  const copy = usePortalCopy();
  const navigate = useNavigate();
  const session = useSession();
  const account = usePortalData('ep_employee_access', session?.user?.id, copy.noAccess, employeeAccess);
  const action = useAction();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  return <Shell><section className="portal-card portal-auth"><h1>{copy.setup}</h1>
    {session === undefined || (session && account.loading) ? <p role="status">{copy.loading}</p> :
      !session || !account.data ? <><p>{copy.setupHint}</p><Link to={EMPLOYEE_LOGIN_URL}>{copy.login}</Link></> :
      <form className="portal-form" onSubmit={event => {
        event.preventDefault();
        if (password.length < 12 || password !== confirmation) { action.setError(copy.badPassword); return; }
        action.run(async () => {
          const { error } = await supabase.auth.updateUser({ password });
          if (error) throw error;
          navigate('/employee/dashboard', { replace: true });
        });
      }}>
        <Messages state={action} />
        <label>{copy.newPassword}<input type="password" autoComplete="new-password" required minLength={12} value={password} onChange={e => setPassword(e.target.value)} /></label>
        <label>{copy.confirm}<input type="password" autoComplete="new-password" required minLength={12} value={confirmation} onChange={e => setConfirmation(e.target.value)} /></label>
        <button type="submit" className="btn btn-primary" disabled={action.busy}>{copy.savePassword}</button>
      </form>}
  </section></Shell>;
}

const fieldKeys = ['project_id', 'work_date', 'start_time', 'end_time', 'description', 'kilometers', 'travel_hours', 'travel_from', 'travel_to'];
function makeEntry(row) {
  return Object.fromEntries(fieldKeys.map(key => [key, row?.[key] ?? (key === 'work_date' ? stockholmDate() : '')]));
}

function EntryFields({ entry, setEntry, projects, admin = false, busy }) {
  const copy = usePortalCopy();
  const shift = calculateShiftHours(entry.start_time, entry.end_time);
  const field = (key, label, options = {}) =>
    <label>{label}<input {...options} value={entry[key] ?? ''} onChange={e => setEntry({ ...entry, [key]: e.target.value })} /></label>;
  return <fieldset className="portal-fields" disabled={busy}>
    <label>{copy.project}<select aria-label={copy.project} required value={entry.project_id} onChange={e => setEntry({ ...entry, project_id: e.target.value })}>
      <option value="">{copy.selectProject}</option>
      {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select></label>
    {field('work_date', copy.workDate, { type: 'date', max: stockholmDate(), required: true })}
    {field('start_time', copy.start, { type: 'time', required: true })}
    {field('end_time', copy.end, { type: 'time', required: true })}
    {shift > 0 && <p className="portal-wide">{copy.shift}: <strong>{shift.toFixed(2)} h</strong></p>}
    <label className="portal-wide">{copy.description}<textarea required maxLength={1000} rows={3}
      value={entry.description} onChange={e => setEntry({ ...entry, description: e.target.value })} /></label>
    {admin && <>
      {field('normal_hours', copy.normal, { type: 'number', step: '.01', min: '0', max: '24' })}
      {field('normal_overtime', copy.normalOt, { type: 'number', step: '.01', min: '0', max: '24' })}
      {field('weekend_overtime', copy.weekendOt, { type: 'number', step: '.01', min: '0', max: '24' })}
    </>}
    <details className="portal-wide portal-travel" open={Boolean(entry.kilometers || entry.travel_hours || entry.travel_from || entry.travel_to) || undefined}>
      <summary>{copy.travel}</summary>
      <div className="portal-fields">
        {field('kilometers', copy.km, { type: 'number', step: '1', min: '1' })}
        {field('travel_hours', copy.travelHours, { type: 'number', step: '.01', min: '.01', max: '24' })}
        {field('travel_from', copy.from, { maxLength: 120 })}
        {field('travel_to', copy.to, { maxLength: 120 })}
      </div>
    </details>
  </fieldset>;
}

function History({ row }) {
  const copy = usePortalCopy();
  const { lang } = useLanguage();
  return <ul className="portal-timeline">
    {(row.events || []).map((event, i) => <li key={i}>
      <strong>{copy[event.kind] || event.kind}</strong>
      <small>{new Date(event.at).toLocaleString(lang === 'sv' ? 'sv-SE' : 'en-GB', { timeZone: 'Europe/Stockholm' })}</small>
      {event.note && <p>{event.note}</p>}
    </li>)}
  </ul>;
}

function SubmissionCard({ row, children }) {
  const copy = usePortalCopy();
  return <article className="portal-card portal-row">
    <div className="portal-heading">
      <div><h3>{row.employee_name ? `${row.employee_name} · ` : ''}{row.project_name}</h3>
        <p>{row.work_date} · {row.start_time.slice(0, 5)}–{row.end_time.slice(0, 5)}{row.hours != null && ` · ${Number(row.hours)} h`}</p></div>
      <span className={`portal-status portal-status--${row.status}`}>{copy[row.status]}</span>
    </div>
    <p className="portal-description">{row.description}</p>
    {row.events?.length > 0 && <History row={row} />}
    {children}
  </article>;
}


const EMPLOYEE_PANELS = {
  dashboard: 'overview',
  projects: 'projects',
  'work-entry': 'log',
  history: 'history',
  profile: 'profile',
};
const EMPLOYEE_PATHS = Object.fromEntries(Object.entries(EMPLOYEE_PANELS).map(([segment, panel]) => [panel, '/employee/' + segment]));

function AssignedProjects({ projects, copy, preview = false }) {
  return <section className="card employee-dashboard-card">
    <div className="card-header">
      <div><h2>{copy.assigned}</h2><p>{copy.projectsHelp}</p></div>
      {preview && <Link className="btn btn-outline btn-sm" to={EMPLOYEE_PATHS.projects}>{copy.viewProjects}</Link>}
    </div>
    <div className="card-body">
      {projects.length ? <ul className="employee-project-list">
        {(preview ? projects.slice(0, 5) : projects).map(project =>
          <li key={project.id}><FolderKanban size={17} aria-hidden="true" /><span>{project.name}</span></li>)}
      </ul> : <p>{copy.noProjects}</p>}
    </div>
  </section>;
}

async function readEmployeeDashboard() {
  try { return await rpc('ep_employee_dashboard'); }
  catch (error) {
    if (error.code !== 'PGRST202') throw error;
    return rpc('ep_employee_home');
  }
}

export function EmployeeDashboard() {
  const copy = usePortalCopy();
  const session = useSession();
  const account = usePortalData('ep_employee_dashboard', session?.user?.id, copy.noAccess, readEmployeeDashboard);
  const access = usePortalData('ep_employee_access', session?.user?.id, copy.noAccess, employeeAccess);
  const action = useAction();
  const navigate = useNavigate();
  const { section } = useParams();
  const view = Object.hasOwn(EMPLOYEE_PANELS, section) ? EMPLOYEE_PANELS[section] : null;
  const [filter, setFilter] = useState('all');
  const [older, setOlder] = useState(null);
  const [revisionId, setRevisionId] = useState(null);
  const [entry, setEntry] = useState(() => makeEntry());
  const [note, setNote] = useState('');
  const photo = useEmployeePhoto({ ownUserId: access.data && !access.data.must_change_password ? session?.user?.id : null });
  const readHistory = useCallback(() => rpc('ep_employee_history', { p_status: filter }), [filter]);
  const historyKey = view === 'history' && account.data?.totals ? `${session?.user?.id}/${filter}` : null;
  const history = usePortalData('ep_employee_history', historyKey, copy.historyError, readHistory);
  const refreshDashboard = account.refresh;
  useEffect(() => {
    if (!session?.user?.id) return;
    const onFocus = () => {
      if (document.visibilityState === 'visible') refreshDashboard();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [session?.user?.id, refreshDashboard]);
  useEffect(() => {
    if (view === 'log' || view === 'projects') refreshDashboard();
  }, [view, refreshDashboard]);
  const show = next => navigate(EMPLOYEE_PATHS[next]);
  if (session === undefined) return <Shell><p role="status">{copy.loading}</p></Shell>;
  if (!session) return <Navigate to={EMPLOYEE_LOGIN_URL} replace />;
  if (!view) return <Navigate to={EMPLOYEE_PATHS.overview} replace />;
  if (access.loading && !access.data) return <Shell signedIn><p role="status">{copy.loading}</p></Shell>;
  if (!access.data || access.error) return <Shell signedIn><p role="alert">{copy.noAccess}</p></Shell>;
  if (access.data.must_change_password) return <Navigate to="/employee/setup" replace />;
  const data = account.data;
  const submissions = data?.submissions ?? [];
  const counts = data?.totals ?? {
    pending: submissions.filter(row => row.status === 'pending').length,
    recorded: submissions.filter(row => row.status === 'approved').length,
    returned: submissions.filter(row => row.status === 'returned').length,
  };
  const startingPage = history.data ?? [];
  const loaded = older?.key === historyKey ? older : { entries: startingPage.slice(0, 25), more: startingPage.length > 25 };
  const rows = view === 'overview' ? submissions.slice(0, 3) : historyKey ? loaded.entries
    : submissions.filter(row => filter === 'all' || row.status === filter || (filter === 'recorded' && row.status === 'approved'));
  const more = historyKey && loaded.more;
  const refresh = () => { setOlder(null); account.refresh(); access.refresh(); history.refresh(); };
  const openHistory = (status = 'all') => { setOlder(null); setFilter(status); history.refresh(); show('history'); };
  const loadOlder = () => action.run(async () => {
    const last = rows.at(-1);
    const next = await rpc('ep_employee_history', { p_status: filter, p_before_date: last.work_date, p_before_id: last.id });
    setOlder({ key: historyKey, entries: [...rows, ...next.slice(0, 25)], more: next.length > 25 });
  }, copy.historyError);
  const titles = { overview: copy.dashboardTitle, projects: copy.assigned, log: copy.workPanel, history: copy.workHistory, profile: copy.profile };
  const subtitles = { overview: copy.intro, projects: copy.projectsHelp, log: copy.logHelp, history: copy.historyHelp, profile: copy.profileHelp };
  const employee = {
    name: data?.name, email: session.user.email, role: copy.employeeRole, avatarUrl: photo.url, profile: copy.profile, title: titles[view], subtitle: subtitles[view],
    items: [
      { to: EMPLOYEE_PATHS.overview, label: copy.overview, icon: LayoutDashboard },
      { to: EMPLOYEE_PATHS.projects, label: copy.assigned, icon: FolderKanban },
      { to: EMPLOYEE_PATHS.log, label: copy.workPanel, icon: Plus },
      { to: EMPLOYEE_PATHS.history, label: copy.workHistory, icon: ClipboardList },
      { to: EMPLOYEE_PATHS.profile, label: copy.profile, icon: UserRound },
    ],
    onLogout: () => action.run(async () => {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
      navigate(EMPLOYEE_LOGIN_URL, { replace: true });
    }, copy.config),
  };
  return <Layout employee={employee}>
    <div className="dashboard-page employee-dashboard">
        <div className="employee-dashboard-tools">
          <button type="button" className="btn btn-outline btn-sm" disabled={account.loading} onClick={refresh}>{copy.refresh}</button>
        </div>
        <Messages state={account} /><Messages state={action} />
        {account.loading && <p role="status">{copy.loading}</p>}
        {data && <>
          {view === 'overview' && <>
            <section className="workflow-banner" aria-label={copy.workspace}>
              <div className="employee-dashboard-identity"><EmployeePhoto url={photo.url} name={data.name} /><div><h2>{copy.greeting}, {data.name}</h2><p>{copy.bannerHelp}</p></div></div>
              <div className="workflow-actions">
                <Link className="btn btn-primary" to={EMPLOYEE_PATHS.log}><Plus size={16} aria-hidden="true" />{copy.logWork}</Link>
                <button type="button" className="btn btn-outline" onClick={() => openHistory()}><ClipboardList size={16} aria-hidden="true" />{copy.workHistory}</button>
              </div>
            </section>
            <div className="stat-grid portal-workspace-stats">
              <StatCard label={copy.assigned} value={data.projects.length} colorClass="purple" icon={FolderKanban} />
              <StatCard label={copy.pending} value={counts.pending} colorClass="blue" icon={Clock} />
              <StatCard label={copy.recorded} value={counts.recorded} colorClass="green" icon={CalendarCheck} />
              <StatCard label={copy.returned} value={counts.returned} colorClass="orange" icon={ClipboardList} />
            </div>
            {counts.returned > 0 && <button type="button" className="btn btn-outline" onClick={() => openHistory('returned')}>{copy.returned}</button>}
          </>}
          {view === 'projects' && <AssignedProjects projects={data.projects} copy={copy} />}
          {view === 'profile' && <section className="card employee-dashboard-card">
            <div className="card-header"><div className="employee-dashboard-identity"><EmployeePhoto url={photo.url} name={data.name} /><div><h2>{data.name}</h2><p>{copy.activeAccount}</p></div></div></div>
            <dl className="card-body employee-self-details">
              <div><dt>{copy.employeeName}</dt><dd>{data.name}</dd></div>
              <div><dt>{copy.email}</dt><dd>{session.user.email}</dd></div>
            </dl>
            <div className='employee-self-photo-tools'><EmployeePhotoUpload key={photo.path} {...photo} /></div>
          </section>}
          {view === 'log' && <section className="portal-card">
            <h2>{revisionId ? copy.revise : copy.newEntry}</h2>
            {!data.projects.length ? (account.loading ? null : <p>{copy.noProjects}</p>) :
              <form id="employee-work-submission" className="portal-form" onSubmit={event => {
                event.preventDefault();
                action.run(async () => {
                  await rpc('ep_employee_submit', { p_id: revisionId, p_entry: { ...entry, note } });
                  setEntry(makeEntry()); setNote(''); setRevisionId(null); action.setNotice(copy.sent); account.refresh();
                  openHistory('pending');
                });
              }}>
                <EntryFields entry={entry} setEntry={setEntry} projects={data.projects} busy={action.busy || account.loading} />
                <label>{copy.employeeNote}<textarea maxLength={1000} rows={2} value={note} onChange={e => setNote(e.target.value)} /></label>
                <div className="portal-actions">
                  <button type="submit" className="btn btn-primary" disabled={action.busy || account.loading}>{action.busy ? copy.saving : copy.submit}</button>
                  {revisionId && <button type="button" className="btn btn-ghost" disabled={action.busy} onClick={() => {
                    setRevisionId(null); setEntry(makeEntry()); setNote(''); openHistory();
                  }}>{copy.cancel}</button>}
                </div>
              </form>}
          </section>}
          {(view === 'history' || view === 'overview') && <section className="card employee-dashboard-card">
            <div className="card-header">
              <h2>{view === 'overview' ? copy.activity : copy.statusHeading}</h2>
              {view === 'overview'
                ? <button type="button" className="btn btn-outline" onClick={() => openHistory()}>{copy.viewHistory}</button>
                : <select aria-label={copy.statusHeading} value={filter} onChange={e => { setOlder(null); setFilter(e.target.value); }}>
                  {['all', 'recorded', 'pending', 'returned'].map(status => <option key={status} value={status}>{copy[status]}</option>)}
                </select>}
            </div>
            <div className="card-body">
            {historyKey && <Messages state={history} />}
            {historyKey && history.loading && <p role="status">{copy.loading}</p>}
            {!rows.length && (!historyKey || (!history.loading && !history.error)) && <p className="portal-card">{copy.noEntries}</p>}
            {rows.map(row => <SubmissionCard key={row.id} row={row}>
              {row.status === 'returned' && <button type="button" className="btn btn-outline" disabled={action.busy} onClick={() => {
                setRevisionId(row.id); setEntry(makeEntry(row)); setNote(''); show('log');
              }}>{copy.revise}</button>}
            </SubmissionCard>)}
            {more && <button type="button" className="btn btn-outline" disabled={action.busy || history.loading} onClick={loadOlder}>{copy.older}</button>}
            </div>
          </section>}
          {view === 'overview' && <AssignedProjects projects={data.projects} copy={copy} preview />}
        </>}
    </div>
  </Layout>;
}

function AdminReviewForm({ row, projects, onDone, onCancel }) {
  const copy = usePortalCopy();
  const action = useAction();
  const [entry, setEntry] = useState(() => makeEntry(row));
  const [note, setNote] = useState('');
  const choices = projects.some(p => p.id === row.project_id)
    ? projects : [{ id: row.project_id, name: row.project_name }, ...projects];
  const review = kind => {
    if (kind === 'returned' && !note.trim()) { action.setError(copy.requireNote); return; }
    action.run(async () => {
      await rpc('ep_admin_review', { p_id: row.id, p_action: kind, p_entry: entry, p_note: note });
      onDone(copy.reviewed);
    });
  };
  return <form className="portal-form portal-review-form" onSubmit={event => { event.preventDefault(); review('approved'); }}>
    <Messages state={action} />
    <EntryFields entry={entry} setEntry={setEntry} projects={choices} admin busy={action.busy} />
    <label>{copy.adminNote}<textarea maxLength={1000} rows={2} value={note} onChange={e => setNote(e.target.value)} />
      <small>{copy.noteRequired}</small>
    </label>
    <div className="portal-actions">
      <button type="submit" className="btn btn-primary" disabled={action.busy}>{copy.approve}</button>
      <button type="button" className="btn btn-outline" disabled={action.busy} onClick={() => review('returned')}>{copy.return}</button>
      <button type="button" className="btn btn-ghost" disabled={action.busy} onClick={onCancel}>{copy.cancel}</button>
    </div>
  </form>;
}

export function AdminEmployeePortal() {
  const copy = usePortalCopy();
  const admin = usePortalData('ep_admin_home', true, copy.config);
  const action = useAction();
  const reviewAction = useAction();
  const [employeeId, setEmployeeId] = useState('');
  const [projectDraft, setProjectDraft] = useState(null);
  const [invite, setInvite] = useState(null);
  const [status, setStatus] = useState('pending');
  const [selectedId, setSelectedId] = useState(null);
  const employee = admin.data?.employees.find(item => item.id === employeeId);
  const savedProjects = employee?.project_ids ?? [];
  const selectedProjects = projectDraft ?? savedProjects;
  const activeProjects = admin.data?.projects ?? [];
  const checkedCount = activeProjects.filter(project => selectedProjects.includes(project.id)).length;
  const projectsChanged = activeProjects.some(project =>
    selectedProjects.includes(project.id) !== savedProjects.includes(project.id));
  const rows = admin.data?.submissions.filter(row => status === 'all' || row.status === status) || [];
  return <div className="employee-admin">
    <div className="portal-heading"><div><h2>{copy.admin}</h2><p>{copy.realWork}</p></div>
      <button type="button" className="btn btn-outline" disabled={admin.loading} onClick={admin.refresh}>{copy.refresh}</button></div>
    <Messages state={admin} />
    {admin.loading && <p role="status">{copy.loading}</p>}
    {admin.data && <>
      <section className="portal-card portal-form">
        <h3>{copy.settings}</h3><p>{copy.manage} <Link to="/employees">{copy.staffList}</Link></p>
        <label className="portal-employee-picker">{copy.employee}<select aria-label={copy.employee} value={employeeId} disabled={action.busy} onChange={event => {
          const id = event.target.value;
          setEmployeeId(id);
          setProjectDraft(null);
          setInvite(null); action.setError(''); action.setNotice('');
        }}>
          <option value="">{copy.selectEmployee}</option>
          {admin.data.employees.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        {employee && <>
          <p className="portal-account-status"><span className="portal-status">{employee.linked ? `${copy.linked} · ${employee.account_email} · ${employee.enabled ? copy.portalEnabled : copy.portalDisabled}`
            : employee.account_email ? copy.pendingLink : copy.notLinked}</span></p>
          {!employee.email && <p>{copy.noEmail}</p>}
          <fieldset className="portal-projects">
            <legend>{copy.projectAccessLabel}</legend><div className="portal-project-grid">
            {!admin.data.projects.length && <p>{copy.noActiveProjects}</p>}
            {admin.data.projects.map(project => <label key={project.id}>
              <input type="checkbox" checked={selectedProjects.includes(project.id)}
                disabled={action.busy || admin.loading || employee.status !== 'Active'} onChange={event => {
                  const checked = event.target.checked;
                  action.setError(''); action.setNotice('');
                  setProjectDraft(current => {
                    const ids = current ?? savedProjects;
                    return checked ? [...ids, project.id] : ids.filter(id => id !== project.id);
                  });
                }} />
              <span>{project.name}</span>
            </label>)}
          </div></fieldset>
          <p className="portal-project-summary" role="status">
            {projectsChanged ? copy.projectChanges : copy.projectsAssigned(checkedCount)}
          </p>
          <div className="portal-actions">
            <button type="button" className="btn btn-outline" disabled={action.busy || admin.loading || !projectsChanged || employee.status !== 'Active'} onClick={() => action.run(async () => {
              const active = new Set(admin.data.projects.map(p => p.id));
              await rpc('ep_admin_set_projects', { p_employee: employee.id, p_projects: selectedProjects.filter(id => active.has(id)) });
              setProjectDraft(null);
              action.setNotice(copy.projectsSaved); admin.refresh();
            })}>{copy.assign}</button>
            {employee.linked ? <button type="button" className="btn btn-outline" disabled={action.busy} onClick={() => action.run(async () => {
              await rpc('ep_admin_set_access', { p_employee: employee.id, p_enabled: !employee.enabled });
              action.setNotice(copy.saved); admin.refresh();
            })}>{employee.enabled ? copy.disable : copy.enable}</button> :
              <button type="button" className="btn btn-primary" disabled={action.busy || !employee.email || !!employee.account_email || employee.status !== 'Active'}
                onClick={() => action.run(async () => {
                  const readiness = await supabase.rpc('ep_employee_access');
                  if (readiness.error) throw new Error(copy.config);
                  const { data, error } = await supabase.functions.invoke('employee-invite', { body: { mode: 'password', employeeId: employee.id } });
                  if (error) {
                    const details = await error.context?.json?.().catch(() => null);
                    throw new Error(details?.error || copy.config);
                  }
                  if (typeof data?.temporaryPassword !== 'string' || !data?.email) throw new Error(copy.config);
                  setInvite({ password: data.temporaryPassword, email: data.email }); admin.refresh();
                })}>{copy.invite}</button>}
          </div>
          <Messages state={action} />
          {invite && <div className="portal-invite">
            <p><strong>{copy.inviteTitle} {invite.email}</strong></p><p>{copy.inviteShare}</p>
            <label>{copy.tempPassword}<input readOnly autoComplete="off" value={invite.password} onFocus={event => event.currentTarget.select()} /></label>
            <button type="button" className="btn btn-outline" onClick={() => action.run(async () => {
              await navigator.clipboard.writeText(`${window.location.origin}${EMPLOYEE_LOGIN_URL}\n${copy.email}: ${invite.email}\n${copy.tempPassword}: ${invite.password}`); action.setNotice(copy.copied);
            })}>{copy.copy}</button>
          </div>}
        </>}
      </section>
      <Messages state={reviewAction} />
      <div className="portal-heading"><div><h3>{copy.queue}</h3><p>{copy.recent}</p></div>
        <label>{copy.queue}<select aria-label={copy.queue} value={status} onChange={event => { setSelectedId(null); setStatus(event.target.value); }}>
          {['pending', 'returned', 'approved', 'all'].map(value => <option key={value} value={value}>{copy[value]}</option>)}
        </select></label></div>
      {!rows.length && <div className="portal-empty-queue">{copy.noEntries}</div>}
      {rows.map(row => <SubmissionCard key={row.id} row={row}>
        {row.status === 'pending' && (selectedId === row.id ?
          <AdminReviewForm row={row} projects={admin.data.projects} onCancel={() => setSelectedId(null)} onDone={note => {
            setSelectedId(null); reviewAction.setNotice(note); admin.refresh();
          }} /> : <button type="button" className="btn btn-primary" onClick={() => setSelectedId(row.id)}>{copy.review}</button>)}
      </SubmissionCard>)}
    </>}
  </div>;
}
