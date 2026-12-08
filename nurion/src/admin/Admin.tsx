import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ArrowRight, ArrowUpRight, BookOpen, CircleHelp, Clock3, FileText, Globe2, Image, Inbox, Layers, LayoutGrid, Link2, ListTree, LogOut, Settings2, Shield, type LucideIcon } from 'lucide-react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { db, errorText, loadWorkspace, type Workspace } from '@/cms/editor-api';
import { catalog, isKey, type ContentKey, type SectionGroup } from '@/cms/registry';
import { Emblem, Monogram } from '@/components/Logo';
import { AdminGate, usePrivateMeta } from './Auth';
import { Editor, formatDate, statusFor } from './Editor';
import { MediaLibrary } from './MediaLibrary';
import { Requests } from './Requests';
import './studio.css';

const sections: { id: string; label: string; Icon: LucideIcon; intro?: string }[] = [
  { id: '', label: 'Overview', Icon: LayoutGrid },
  { id: 'requests', label: 'Requests', Icon: Inbox },
  { id: 'pages', label: 'Homepage', Icon: FileText, intro: 'Edit the homepage hero video, sections, stories and the 404 page.' },
  { id: 'inner', label: 'Inner pages', Icon: Layers, intro: 'Edit About Us, Explore By Concern, The Lounge, The NURÍON Journal articles and Contact & FAQs.' },
  { id: 'media', label: 'Media library', Icon: Image },
  { id: 'services', label: 'Services', Icon: ListTree, intro: 'Edit Popular Services, the 7 service categories, and all 61 service cards & detail pages.' },
  { id: 'other', label: 'Other website content', Icon: BookOpen, intro: 'Update the shared founders, team, values and care information used across pages.' },
  { id: 'global', label: 'Navigation & footer', Icon: Link2, intro: 'Change the shared links, booking buttons and contact information.' },
  { id: 'seo', label: 'SEO & settings', Icon: Globe2, intro: 'Manage the title and descriptions that identify NURION online.' },
  { id: 'settings', label: 'Admin settings', Icon: Shield },
];
const keys = (Object.keys(catalog) as ContentKey[]).filter(key => !catalog[key].archived);
const href = (id: string) => id ? `/admin/${id}` : '/admin';
const docStatus = (workspace: Workspace, key: ContentKey) => statusFor(key, workspace.drafts.find(row => row.key === key), workspace.live.find(row => row.key === key));

function PublicationList({ contentKeys, workspace }: { contentKeys: ContentKey[]; workspace: Workspace }) {
  return <div className="studio-panel studio-document-list">
    {contentKeys.map(key => {
      const status = docStatus(workspace, key);
      return <Link key={key} to={`/admin/edit/${key}`} className="studio-doc-row">
        <span className="studio-doc-icon"><FileText size={17} /></span>
        <span className="studio-doc-label"><strong>{catalog[key].title}</strong><small>{catalog[key].description}</small></span>
        <span className="studio-badge" data-state={status}>{status}</span><ArrowRight size={17} className="studio-doc-arrow" />
      </Link>;
    })}
  </div>;
}

function Overview({ workspace }: { workspace: Workspace }) {
  const drafts = keys.filter(key => docStatus(workspace, key) === 'Unpublished draft');
  const published = workspace.live.filter(row => isKey(row.key) && !catalog[row.key].archived).length;
  return <>
    <section className="studio-welcome">
      <div><p className="studio-kicker">NURION · Website studio</p><h1>A considered space<br />to edit.</h1><p>Update the website on your terms. Review a private preview before publishing.</p>
        <Link to="/admin/pages" className="studio-button studio-welcome__button">Edit website pages <ArrowRight size={16} /></Link>
      </div><Monogram className="studio-welcome__mark" />
    </section>
    <div className="studio-metrics" aria-label="Website publishing summary">
      {[
        { value: keys.length, label: 'Content areas', Icon: FileText, to: 'pages' },
        { value: drafts.length, label: 'Unpublished drafts', Icon: Clock3, to: '#studio-drafts' },
        { value: published, label: 'Published updates', Icon: Globe2, to: '#studio-activity' },
        { value: workspace.media.filter(item => !item.deleting).length, label: 'Media files', Icon: Image, to: 'media' },
      ].map(({ value, label, Icon, to }) => <a className="studio-panel studio-metric" href={to.startsWith('#') ? to : href(to)} key={label}><Icon size={18} /><strong>{value}</strong><span>{label}</span></a>)}
    </div>
    <div className="studio-overview-lower">
      <section id="studio-drafts" className="studio-panel studio-overview-panel">
        <div className="studio-panel-head"><Clock3 size={17} /><h2>Drafts to review</h2></div>
        {drafts.length ? <PublicationList contentKeys={drafts} workspace={workspace} /> : <p className="studio-muted">No unpublished drafts. Saved edits will appear here.</p>}
      </section>
      <section id="studio-activity" className="studio-panel studio-overview-panel">
        <div className="studio-panel-head"><ListTree size={17} /><h2>Recent activity</h2></div>
        {workspace.activity.length ? <ul className="studio-activity">{workspace.activity.map(entry => <li key={entry.id}><strong>{entry.action} <span>{isKey(entry.subject) ? catalog[entry.subject].title : entry.subject}</span></strong><time dateTime={entry.created_at}>{formatDate(entry.created_at)}</time></li>)}</ul> : <p className="studio-muted">No activity yet. The original website is live.</p>}
      </section>
    </div>
  </>;
}
function SectionPage({ group, workspace }: { group: SectionGroup; workspace: Workspace }) {
  const nav = sections.find(section => section.id === group)!;
  return <>
    <div className="studio-heading"><div><p className="studio-kicker">Website content</p><h1>{nav.label}</h1><p>{nav.intro}</p></div></div>
    {group === 'pages' && <div className="studio-page-banner"><Globe2 size={20} /><div><strong>Homepage</strong><p>One page, with the original sections and layout kept in place.</p></div><a className="studio-text-link" href="/" target="_blank" rel="noreferrer">View site <ArrowUpRight size={15} /></a></div>}
    <PublicationList contentKeys={keys.filter(key => catalog[key].group === group)} workspace={workspace} />
  </>;
}
function Settings({ session }: { session: Session }) {
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();
  const [busy, setBusy] = useState(false);
  async function password(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMessage(undefined);
    const form = e.currentTarget;
    const data = new FormData(form);
    const value = String(data.get('password'));
    const current = String(data.get('current'));
    if (value !== data.get('confirm')) { setMessage({ text: 'The two passwords do not match.', error: true }); return; }
    setBusy(true);
    try {
      const { error } = await db().auth.updateUser({ password: value, current_password: current });
      if (error) throw error;
      form.reset(); setMessage({ text: 'Password updated.' });
    } catch (error) { setMessage({ text: errorText(error), error: true }); }
    finally { setBusy(false); }
  }
  return <>
    <div className="studio-heading"><div><p className="studio-kicker">Access & security</p><h1>Admin settings</h1><p>Manage the account you use to enter this private studio.</p></div></div>
    <div className="studio-settings-grid">
      <section className="studio-panel studio-settings-card"><div className="studio-panel-head"><Shield size={20} /><h2>Administrator</h2></div><p>Signed in as <strong>{session.user.email}</strong>.</p><p>Access is allowlisted. To invite or remove an editor, contact the Supabase project owner.</p><button className="studio-button" onClick={() => void db().auth.signOut({ scope: 'local' })}><LogOut size={16} /> Sign out</button></section>
      <form className="studio-panel studio-settings-card studio-fields" onSubmit={password}>
        <div className="studio-panel-head"><Settings2 size={20} /><h2>Change password</h2></div>
        <label>Current password<input type="password" name="current" autoComplete="current-password" required /></label>
        <label>New password<input type="password" name="password" autoComplete="new-password" required minLength={12} /></label>
        <label>Confirm password<input type="password" name="confirm" autoComplete="new-password" required minLength={12} /></label>
        {message && <p role={message.error ? 'alert' : 'status'} className={message.error ? 'studio-error' : 'studio-feedback'}>{message.text}</p>}
        <button className="studio-button studio-primary" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button>
      </form>
    </div>
  </>;
}
function EditRoute({ workspace, refresh, session }: { workspace: Workspace; refresh: () => Promise<void>; session: Session }) {
  const { key = '' } = useParams();
  return isKey(key) ? <Editor key={key} docKey={key} workspace={workspace} refresh={refresh} owner={session.user.id} /> : <Navigate to="/admin/pages" replace />;
}
function Studio({ session }: { session: Session }) {
  const [workspace, setWorkspace] = useState<Workspace>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const location = useLocation();
  const refresh = useCallback(async () => { setWorkspace(await loadWorkspace()); }, []);
  const load = () => { setError(''); setAttempt(value => value + 1); };
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    void loadWorkspace(controller).then(next => { if (active) setWorkspace(next); }).catch(cause => { if (active) setError(errorText(cause)); });
    return () => { active = false; controller.abort(); };
  }, [attempt]);
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  return <div className="studio studio-shell">
    <aside className="studio-sidebar">
      <Link to="/admin" className="studio-brand"><Emblem /><span><strong>NURION</strong><small>Website studio</small></span></Link>
      <div className="studio-sidebar__label">Workspace</div>
      <nav aria-label="Studio navigation">{sections.map(({ id, label, Icon }) => <NavLink key={id} end={!id} to={href(id)}><Icon size={17} /><span>{label}</span></NavLink>)}</nav>
      <div className="studio-sidebar__foot"><CircleHelp size={15} /><span>Changes go live only<br />when you publish.</span></div>
    </aside>
    <div className="studio-main">
      <header className="studio-topbar"><span><span className="studio-online" /> Website workspace</span><a href="/" target="_blank" rel="noreferrer" className="studio-text-link">View live site <ArrowUpRight size={15} /></a></header>
      <main className="studio-content" id="studio-main">
        {error ? <div className="studio-panel studio-empty"><h1>Couldn’t load the studio</h1><p role="alert">{error}</p><button className="studio-button" onClick={load}>Try again</button></div> : !workspace ? <div className="studio-panel studio-empty" role="status">Loading your workspace…</div> :
          <Routes>
            <Route index element={<Overview workspace={workspace} />} />
            {(['pages', 'inner', 'services', 'other', 'global', 'seo'] as const).map(group => <Route key={group} path={group} element={<SectionPage group={group} workspace={workspace} />} />)}
            <Route path="requests" element={<Requests />} />
            <Route path="media" element={<MediaLibrary workspace={workspace} refresh={refresh} />} />
            <Route path="edit/:key" element={<EditRoute {...{ workspace, refresh, session }} />} />
            <Route path="settings" element={<Settings session={session} />} />
            <Route path="*" element={<Navigate replace to="/admin" />} />
          </Routes>}
      </main>
    </div>
  </div>;
}
export default function Admin() {
  usePrivateMeta('Website studio');
  return <AdminGate>{session => <Studio key={session.user.id} session={session} />}</AdminGate>;
}