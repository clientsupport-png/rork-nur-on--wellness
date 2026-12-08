import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowUpRight, Copy, Film, Image, Link2, Search, Trash2, Upload } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { addVideo, errorText, removeMedia, signPaths, uploadMedia, type Media, type Workspace } from '@/cms/editor-api';
import { assetRefs, catalog, isKey } from '@/cms/registry';
import type { SignedAssets } from '@/cms/public';
import { formatDate } from './Editor';

function usedBy(value: unknown, url: string): boolean {
  if (typeof value === 'string') return value === url;
  return !!value && typeof value === 'object' && Object.values(value).some(child => usedBy(child, url));
}
const size = (bytes: number | null) => bytes === null ? 'Hosted elsewhere' : bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const direct = (url: string) => /\.(mp4|webm)(?:$|[?#])/i.test(url);
export function MediaLibrary({ workspace, refresh }: { workspace: Workspace; refresh: () => Promise<void> }) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | 'image' | 'video'>('all');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();
  const [signed, setSigned] = useState<SignedAssets>({});
  const [external, setExternal] = useState(false);
  const [params, setParams] = useSearchParams();
  const assetId = params.get('asset');
  const selected = assetId ? workspace.media.find(item => item.id === assetId && !item.deleting) : undefined;
  const [replace, setReplace] = useState<Media>();
  const visible = useMemo(() => workspace.media.filter(item => (kind === 'all' || item.mime_type.startsWith(`${kind}/`)) && item.name.toLowerCase().includes(query.trim().toLowerCase())), [workspace.media, kind, query]);
  const pathKey = JSON.stringify([...new Set([...visible.filter(item => item.path && !item.deleting).map(item => item.path), ...(selected?.path ? [selected.path] : [])])]);
  const refs = (item: Media) => {
    const draft = workspace.drafts.filter(row => usedBy(row.draft, item.url)).map(row => row.key);
    const live = workspace.live.filter(row => usedBy(row.content, item.url)).map(row => row.key);
    return [...new Set([...draft, ...live])];
  };
  useEffect(() => {
    let active = true;
    void signPaths(JSON.parse(pathKey)).then(links => { if (active) setSigned(links); }).catch(() => undefined);
    return () => { active = false; };
  }, [pathKey]);

  async function run(action: () => Promise<string>) {
    setBusy(true); setMessage(undefined);
    try { const text = await action(); try { await refresh(); setMessage({ text }); } catch { setMessage({ text: `${text} The list didn’t refresh. Reload to see the latest changes.` }); } }
    catch (error) { setMessage({ text: errorText(error), error: true }); }
    finally { setBusy(false); }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = new FormData(form);
    void run(async () => {
      await addVideo(String(values.get('name')), String(values.get('url')).trim());
      form.reset(); setExternal(false);
      return 'Hosted video added.';
    });
  }
  const published = new Set(workspace.live.flatMap(row => assetRefs(row.content)));
  const studioLink = (item: Media) => `/admin/media?asset=${encodeURIComponent(item.id)}`;
  async function copy(item: Media) {
    try {
      const privateFile = !!item.path && !published.has(item.url);
      const href = privateFile ? new URL(studioLink(item), window.location.origin).href : item.path ? (await signPaths([item.path], 900))[item.url] : item.url;
      if (!href) throw new Error('No preview URL could be created for this item.');
      await navigator.clipboard.writeText(href);
      setMessage({ text: privateFile ? 'Private studio link copied. Only authorized editors can open it.' : item.path ? 'Preview URL copied. Anyone with this link can open the file until it expires in 15 minutes.' : 'Video URL copied.' });
    } catch (error) { setMessage({ text: errorText(error), error: true }); }
  }
  return <>
    <div className="studio-heading"><div><p className="studio-kicker">Assets</p><h1>Media library</h1><p>Manage the images and videos used across the homepage, stories and inner pages.</p></div>
      <div className="studio-actions">
        <button className="studio-button" disabled={busy} onClick={() => setExternal(v => !v)}><Link2 size={16} /> Hosted video</button>
        <label className="studio-button studio-primary studio-upload"><Upload size={16} /> {busy ? 'Working…' : 'Upload file'}<input type="file" aria-label="Upload file" disabled={busy} accept="image/webp,image/jpeg,image/png,image/avif,image/gif,video/mp4,video/webm" onChange={e => {
          const file = e.target.files?.[0]; e.target.value = '';
          if (file) void run(async () => { await uploadMedia(file); return 'File added to the library.'; });
        }} /></label>
      </div>
    </div>
    {external && <form className="studio-panel studio-inline-form" onSubmit={submit}>
      <label>Display name<input name="name" required maxLength={250} /></label>
      <label>HTTPS video URL<input name="url" type="url" required maxLength={4096} placeholder="https://…" /></label>
      <button className="studio-button studio-primary" disabled={busy}>Add video</button>
      <p>Use a hosted link for videos over 50 MB. Direct MP4 and WebM links can play here; other links open on their host.</p>
    </form>}
    {message && <p role={message.error ? 'alert' : 'status'} className={message.error ? 'studio-error' : 'studio-feedback'}>{message.text}</p>}
    {assetId && !selected && <p className="studio-error" role="status">This file is no longer available in the media library.</p>}
    {replace && <div className="studio-panel studio-replace">
      <div><h2>Replace {replace.name}</h2><p>The new file is added separately. Select it in the editors below and publish to switch the live site. The original stays available until it is no longer in use.</p></div>
      <div className="studio-actions">
        <label className="studio-button studio-primary studio-upload"><Upload size={15} /> Upload new version<input type="file" aria-label="Upload new version" disabled={busy} accept={replace.mime_type.startsWith('image/') ? 'image/webp,image/jpeg,image/png,image/avif,image/gif' : 'video/mp4,video/webm'} onChange={e => {
          const file = e.target.files?.[0]; e.target.value = '';
          if (file) void run(async () => { const item = await uploadMedia(file); return `${item.name} is ready to select in the editor.`; });
        }} /></label>
        <button className="studio-button" onClick={() => setReplace(undefined)}>Done</button>
      </div>
      {!!refs(replace).length && <div className="studio-actions">{refs(replace).map(key => isKey(key) ? <Link className="studio-text-link" key={key} to={`/admin/edit/${key}`}>{catalog[key].title} <ArrowUpRight size={14} /></Link> : null)}</div>}
    </div>}
    <div className="studio-media-tools">
      <label className="studio-search"><Search size={16} /><input aria-label="Search media" placeholder="Search files…" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <select aria-label="Filter media" value={kind} onChange={e => setKind(e.target.value as typeof kind)}><option value="all">All media</option><option value="image">Images</option><option value="video">Videos</option></select>
    </div>
    {!visible.length ? <div className="studio-panel studio-empty"><Image size={25} /><h2>{workspace.media.length ? 'No matching files' : 'No files uploaded yet'}</h2><p>{workspace.media.length ? 'Try another name or filter.' : 'The original website images stay in place until you choose a replacement. Upload an image or video to get started.'}</p></div> :
      <div className="studio-media-grid">{visible.map(item => {
        const video = item.mime_type.startsWith('video/');
        const href = item.path ? signed[item.url] : item.url;
        const inUse = refs(item);
        return <article key={item.id} className="studio-media-card studio-panel">
          <button className="studio-media-thumb" aria-label={`Preview ${item.name}`} onClick={() => setParams({ asset: item.id }, { replace: true })} disabled={item.deleting}>
            {!video && href ? <img src={href} alt="" loading="lazy" /> : video ? <Film size={32} /> : <Image size={32} />}
            <span>{item.deleting ? 'Pending removal' : published.has(item.url) ? 'On site' : video ? 'Video' : 'Image'}</span>
          </button>
          <div className="studio-media-card__body"><h2>{item.name}</h2><p>{size(item.byte_size)} · {formatDate(item.created_at)}</p>
            {!!inUse.length && <p>Used by {inUse.map(key => isKey(key) ? catalog[key].title : key).join(', ')}</p>}
            <div className="studio-actions">
              <button className="studio-icon" aria-label={`Copy URL for ${item.name}`} title={item.path && !published.has(item.url) ? 'Copy private studio link' : 'Copy URL'} disabled={item.deleting} onClick={() => void copy(item)}><Copy size={15} /></button>
              {!item.deleting && <button className="studio-button" onClick={() => setReplace(item)}>Replace file</button>}
              <button className="studio-icon studio-danger" aria-label={`Delete ${item.name}`} title={inUse.length ? 'In use by content' : 'Delete'} disabled={busy || !!inUse.length} onClick={() => {
                if (window.confirm(`Permanently delete “${item.name}”?`)) void run(async () => { await removeMedia(item); return 'File deleted.'; });
              }}><Trash2 size={15} /></button>
            </div>
          </div>
        </article>;
      })}</div>}
    {selected && <MediaPreview item={selected} href={selected.path ? signed[selected.url] : selected.url} close={() => setParams({}, { replace: true })} />}
  </>;
}

import * as Dialog from '@radix-ui/react-dialog';
function MediaPreview({ item, href, close }: { item: Media; href?: string; close: () => void }) {
  const video = item.mime_type.startsWith('video/');
  return <Dialog.Root open onOpenChange={open => { if (!open) close(); }}><Dialog.Portal>
    <Dialog.Overlay className="studio-overlay" /><Dialog.Content className="studio studio-dialog studio-dialog--media">
      <Dialog.Title>{item.name}</Dialog.Title><Dialog.Description>{size(item.byte_size)}</Dialog.Description>
      {href ? video ? item.path || direct(href) ? <video src={href} controls playsInline preload="metadata" /> : <a className="studio-button" href={href} target="_blank" rel="noreferrer">Open hosted video <ArrowUpRight size={16} /></a> : <img src={href} alt={item.name} /> : <p>Preview unavailable.</p>}
      <Dialog.Close asChild><button className="studio-button">Close preview</button></Dialog.Close>
    </Dialog.Content>
  </Dialog.Portal></Dialog.Root>;
}