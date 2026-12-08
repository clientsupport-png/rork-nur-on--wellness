import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ArrowUpRight, LockKeyhole } from 'lucide-react';
import { Emblem } from '@/components/Logo';
import { client, db, errorText } from '@/cms/editor-api';

export function usePrivateMeta(title: string) {
  useEffect(() => {
    const before = document.title;
    const meta = document.createElement('meta');
    meta.name = 'robots'; meta.content = 'noindex, nofollow, noarchive';
    document.head.append(meta); document.title = `${title} — NURION`;
    return () => { document.title = before; meta.remove(); };
  }, [title]);
}
export function PrivateCard({ title, children }: { title: string; children: ReactNode }) {
  return <div className="studio studio-entry"><section className="studio-entry__card">
    <div className="studio-entry__mark"><Emblem /><span>NURION STUDIO</span></div>
    <h1>{title}</h1>{children}
    <a className="studio-text-link" href="/">Back to the website <ArrowUpRight size={14} /></a>
  </section></div>;
}

export function AdminGate({ children, preview = false }: { children: (session: Session) => ReactNode; preview?: boolean }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [access, setAccess] = useState<{ id: string; allowed: boolean; error?: string }>();
  const [retry, setRetry] = useState(0);
  const userId = session?.user.id;
  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_event, next) => { if (!next) setAccess(undefined); setSession(next); });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!userId) return;
    let disposed = false;
    let version = 0;
    const verify = () => {
      const attempt = ++version;
      void db().rpc('cms_is_admin').then(({ data, error }) => {
        if (!disposed && attempt === version) setAccess({ id: userId, allowed: data === true && !error, error: error ? 'Could not verify access. Check your connection and try again.' : undefined });
      });
    };
    const onVisible = () => { if (document.visibilityState === 'visible') verify(); };
    verify();
    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(onVisible, 60_000);
    return () => { disposed = true; clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [userId, retry]);

  if (!client) return <PrivateCard title="Connect the studio"><p>The website is using its original content. Configure Supabase and apply the CMS migration to enable editing.</p></PrivateCard>;
  if (session === undefined || (session && access?.id !== session.user.id)) return <PrivateCard title="Opening the studio"><p role="status">Verifying access…</p></PrivateCard>;
  if (!session) return preview ? <PrivateCard title="Private preview"><p>Sign in to the studio and open a new preview from the editor.</p><a className="studio-button studio-primary" href="/admin">Go to studio</a></PrivateCard> : <Login />;
  if (!access?.allowed) return <PrivateCard title={access?.error ? 'Access could not be verified' : 'Access is restricted'}>
    <p role="alert">{access?.error || 'This account is not on the administrator allowlist.'}</p>
    <div className="studio-actions">{access?.error && <button className="studio-button" onClick={() => setRetry(n => n + 1)}>Try again</button>}
      <button className="studio-button" onClick={() => void db().auth.signOut({ scope: 'local' })}>Sign out</button></div>
  </PrivateCard>;
  return children(session);
}

function Login() {
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setIssue('');
    try {
      const { error } = await db().auth.signInWithPassword({ email: String(form.get('email')).trim(), password: String(form.get('password')) });
      if (error) throw error;
    } catch (error) { setIssue(errorText(error)); }
    finally { setBusy(false); }
  }
  return <PrivateCard title="Welcome back.">
    <p>Sign in with your administrator account to edit the NURION website.</p>
    <form className="studio-entry__form" onSubmit={submit}>
      <label>Email address<input type="email" name="email" autoComplete="username" required /></label>
      <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
      {issue && <p className="studio-error" role="alert">{issue}</p>}
      <button className="studio-button studio-primary" disabled={busy}><LockKeyhole size={15} /> {busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  </PrivateCard>;
}