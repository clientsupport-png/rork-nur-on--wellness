import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { db, errorText } from '@/cms/editor-api';
import type { Database } from '@/integrations/supabase/types';
import { formatDate } from './Editor';

type Request = Database['public']['Tables']['consultation_requests']['Row'];

const interests: Record<string, string> = {
  'expert-care': 'Beauty',
  pause: 'Recovery',
  move: 'Movement',
  longevity: 'Longevity',
  unsure: 'Not sure yet',
};
const times: Record<string, string> = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', flexible: 'Flexible' };

/** Everything guests have sent from the website's booking and contact forms, newest first. */
export function Requests() {
  const [rows, setRows] = useState<Request[]>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setError('');
    void db().from('consultation_requests').select('*').order('created_at', { ascending: false }).limit(200)
      .then(({ data, error: cause }) => {
        if (!active) return;
        if (cause) setError(errorText(cause)); else setRows(data ?? []);
      });
    return () => { active = false; };
  }, [attempt]);

  const reload = useCallback(() => setAttempt(value => value + 1), []);

  async function mark(row: Request, status: 'new' | 'handled') {
    setBusy(row.id); setError('');
    const { error: cause } = await db().from('consultation_requests').update({ status }).eq('id', row.id);
    if (cause) setError(errorText(cause));
    else setRows(list => list?.map(item => item.id === row.id ? { ...item, status } : item));
    setBusy('');
  }

  const waiting = rows?.filter(row => row.status === 'new').length ?? 0;

  return <>
    <div className="studio-heading">
      <div>
        <p className="studio-kicker">From the website</p>
        <h1>Requests</h1>
        <p>Consultation requests and questions guests send from the website arrive here. Reply to each guest directly, then mark it handled.</p>
      </div>
      <button className="studio-button" onClick={reload}><RefreshCw size={16} /> Refresh</button>
    </div>
    {error && <p role="alert" className="studio-error studio-requests__error">{error}</p>}
    {!rows ? (error ? null : <div className="studio-panel studio-empty" role="status">Loading requests…</div>) : rows.length === 0 ? (
      <div className="studio-panel studio-empty"><h2>No requests yet</h2><p className="studio-muted">When a guest books a consultation or sends a question, it appears here.</p></div>
    ) : <>
      <p className="studio-muted studio-requests__count">{waiting === 0 ? 'Nothing waiting for a reply.' : `${waiting} waiting for a reply.`}</p>
      <ul className="studio-panel studio-requests">
        {rows.map(row => {
          const handled = row.status === 'handled';
          return <li key={row.id} className="studio-request" data-handled={handled}>
            <div className="studio-request__head">
              <strong>{row.name}</strong>
              <span className="studio-badge" data-state={handled ? 'Published' : 'Unpublished draft'}>{handled ? 'Handled' : 'New'}</span>
              <span className="studio-badge">{row.kind === 'question' ? 'Question' : 'Consultation'}</span>
              {row.emailed_at ? (
                <span className="studio-badge" data-state="Published" title={`Email sent ${formatDate(row.emailed_at)}`}>Emailed</span>
              ) : row.email_error ? (
                <span className="studio-badge" title={row.email_error}>Email pending</span>
              ) : (
                <span className="studio-badge">Saved only</span>
              )}
              <time dateTime={row.created_at}>{formatDate(row.created_at)}</time>
            </div>
            <dl className="studio-request__facts">
              <div><dt>Phone</dt><dd><a href={`tel:${row.phone.replace(/[^+0-9]/g, '')}`}>{row.phone}</a>{row.whatsapp_updates ? ' · prefers WhatsApp' : ''}</dd></div>
              {row.email && <div><dt>Email</dt><dd><a href={`mailto:${row.email}`}>{row.email}</a></dd></div>}
              {row.interest && <div><dt>Interest</dt><dd>{interests[row.interest] ?? row.interest}</dd></div>}
              {row.time_preference && <div><dt>Preferred time</dt><dd>{times[row.time_preference] ?? row.time_preference}</dd></div>}
              {row.page && <div><dt>Sent from</dt><dd>{row.page}</dd></div>}
            </dl>
            {row.message && <p className="studio-request__message">{row.message}</p>}
            {!row.emailed_at && row.email_error && (
              <p className="studio-request__email-note">Email notification note: {row.email_error}</p>
            )}
            <div className="studio-actions">
              <button className="studio-button" disabled={busy === row.id} onClick={() => void mark(row, handled ? 'new' : 'handled')}>
                {busy === row.id ? 'Saving…' : handled ? 'Mark as new' : 'Mark handled'}
              </button>
            </div>
          </li>;
        })}
      </ul>
    </>}
  </>;
}
