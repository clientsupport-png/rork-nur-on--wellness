import { useEffect, useState } from 'react';
import { Metadata } from '@/cms/Metadata';
import { EditionProvider, fetchEdition, type Edition } from '@/cms/public';
import { signPreview } from '@/cms/editor-api';
import { catalog, inspect, isKey, type ContentKey, type Doc } from '@/cms/registry';
import { E3BookingProvider } from '@/edition3/components/E3BookingContext';
import { E3ContentProvider } from '@/edition3/E3ContentProvider';
import { E3About } from '@/edition3/pages/E3About';
import { E3Concerns } from '@/edition3/pages/E3Concerns';
import { E3Contact } from '@/edition3/pages/E3Contact';
import { E3Home } from '@/edition3/pages/E3Home';
import { E3Journal } from '@/edition3/pages/E3Journal';
import { E3Lounge } from '@/edition3/pages/E3Lounge';
import { E3NotFound } from '@/edition3/pages/E3NotFound';
import { E3Services } from '@/edition3/pages/E3Services';
import { SmoothScroll } from '@/scroll/SmoothScroll';
import { AdminGate, PrivateCard, usePrivateMeta } from './Auth';
import './studio.css';

const prefix = 'nurion-preview:';
const ttl = 30 * 60_000;
interface Selection { owner: string; key: ContentKey; content: Doc; expires: number }
export function openPreview(owner: string, key: ContentKey, content: Doc) {
  const selected = crypto.randomUUID();
  const storageKey = `${prefix}${selected}`;
  const selection: Selection = { owner, key, content, expires: Date.now() + ttl };
  sessionStorage.setItem(storageKey, JSON.stringify(selection));
  const tab = window.open(`/admin/preview?edition=${selected}${catalog[key].anchor ?? ''}`, '_blank');
  sessionStorage.removeItem(storageKey);
  if (!tab) throw new Error('Allow pop-ups for the studio, then try Preview again.');
}
function readSelection(owner: string): Selection | null {
  try {
    const id = new URLSearchParams(location.search).get('edition');
    if (!id || !/^[a-f0-9-]{36}$/.test(id)) return null;
    const selected = JSON.parse(sessionStorage.getItem(`${prefix}${id}`) ?? 'null') as Selection | null;
    return selected && selected.owner === owner && selected.expires > Date.now() && isKey(selected.key) ? selected : null;
  } catch { return null; }
}
function PreviewSite({ owner }: { owner: string }) {
  const [selected] = useState(() => readSelection(owner));
  const [edition, setEdition] = useState<Edition>();
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!selected) return;
    let active = true;
    const controller = new AbortController();
    const { content } = inspect(selected.key, selected.content);
    const timeout = window.setTimeout(() => controller.abort(), 3_000);
    const expiry = window.setTimeout(() => setExpired(true), Math.max(0, selected.expires - Date.now()));
    const stopWaiting = new Promise<Record<string, string>>(resolve => controller.signal.addEventListener('abort', () => resolve({}), { once: true }));
    void Promise.all([
      fetchEdition(controller.signal).catch((): Edition => ({ content: {}, assets: {} })),
      Promise.race([signPreview(content).catch(() => ({})), stopWaiting]),
    ]).then(([live, assets]) => {
      if (active) setEdition({ content: { ...live.content, [selected.key]: content }, assets: { ...live.assets, ...assets }, preview: true });
    }).finally(() => clearTimeout(timeout));
    return () => { active = false; clearTimeout(timeout); clearTimeout(expiry); controller.abort(); };
  }, [selected]);
  if (!selected || expired) return <PrivateCard title="Preview not available"><p>Open a fresh preview from the editor. Private previews expire after 30 minutes and cannot be shared by link.</p><a className="studio-button" href="/admin">Go to studio</a></PrivateCard>;
  if (!edition) return <PrivateCard title="Preparing preview"><p role="status">Opening your unpublished changes…</p></PrivateCard>;
  function renderPage(key: ContentKey) {
    switch (key) {
      case 'about-page':
      case 'about':
      case 'founder':
        return <E3About />;
      case 'services-page':
        return <E3Services />;
      case 'concerns-page':
        return <E3Concerns />;
      case 'lounge-page':
        return <E3Lounge />;
      case 'journal-page':
        return <E3Journal />;
      case 'contact-page':
        return <E3Contact />;
      case 'not-found':
        return <E3NotFound />;
      default:
        return <><Metadata /><E3Home /></>;
    }
  }
  return <EditionProvider edition={edition}>
    <E3ContentProvider>
      <E3BookingProvider>
        <div className="studio-preview" role="note"><span>Private preview · {catalog[selected.key].title}</span><a href="/admin">Back to studio</a></div>
        <SmoothScroll>{renderPage(selected.key)}</SmoothScroll>
      </E3BookingProvider>
    </E3ContentProvider>
  </EditionProvider>;
}
export default function Preview() {
  usePrivateMeta('Private preview');
  useEffect(() => { window.opener = null; }, []);
  return <AdminGate preview>{session => <PreviewSite key={session.user.id} owner={session.user.id} />}</AdminGate>;
}