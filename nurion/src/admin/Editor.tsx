import { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, RotateCcw, Save, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { discardDocument, errorText, loadWorkspace, saveDocument, type Draft, type Live, type Workspace } from '@/cms/editor-api';
import { catalog, defaultDoc, inspect, signature, type ContentKey } from '@/cms/registry';
import { Fields } from './Fields';
import { openPreview } from './Preview';

export function statusFor(key: ContentKey, draft?: Draft, live?: Live) {
  if (draft && (!live || signature(inspect(key, draft.draft).content) !== signature(inspect(key, live.content).content))) return 'Unpublished draft';
  return live ? 'Published' : 'Original site';
}
export const formatDate = (timestamp: string) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(timestamp));

export function Editor({ docKey, workspace, refresh, owner }: { docKey: ContentKey; workspace: Workspace; refresh: () => Promise<void>; owner: string }) {
  const descriptor = catalog[docKey];
  const currentDraft = workspace.drafts.find(row => row.key === docKey);
  const live = workspace.live.find(row => row.key === docKey);
  const [saved, setSaved] = useState(() => currentDraft ? inspect(docKey, currentDraft.draft).content : defaultDoc(docKey));
  const [content, setContent] = useState(saved);
  const [stamp, setStamp] = useState(currentDraft?.updated_at ?? null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const blocked = busy || uploading;
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean }>();
  const [checked, setChecked] = useState(false);
  const [confirm, setConfirm] = useState<'publish' | 'discard' | null>(null);
  const dirty = signature(content) !== signature(saved);
  const status = statusFor(docKey, currentDraft, live);
  const prepared = inspect(docKey, content);
  const hasDraft = status === 'Unpublished draft';

  useEffect(() => {
    if (!dirty && !uploading) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    function guard(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!link || link.target || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.pathname === location.pathname) return;
      if (!window.confirm('Leave this page and lose your unsaved changes?')) { event.preventDefault(); event.stopPropagation(); }
    }
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', guard, true);
    return () => { window.removeEventListener('beforeunload', warn); document.removeEventListener('click', guard, true); };
  }, [dirty, uploading]);

  function validate() {
    setChecked(true); setFeedback(undefined);
    if (prepared.issues.length) {
      setFeedback({ text: `${prepared.issues.length} ${prepared.issues.length === 1 ? 'field needs' : 'fields need'} attention. Check empty fields or invalid links before continuing.`, error: true });
      return false;
    }
    return true;
  }
  async function save(publish: boolean) {
    if (!validate()) return;
    setConfirm(null); setBusy(true);
    try {
      const updatedAt = await saveDocument(docKey, prepared.content, publish, stamp);
      setStamp(updatedAt); setSaved(prepared.content); setContent(prepared.content);
      try { await refresh(); setFeedback({ text: publish ? 'Published. Visitors will see this edition on their next page load.' : 'Draft saved. The public website hasn’t changed.' }); }
      catch { setFeedback({ text: `${publish ? 'Published' : 'Draft saved'}, but the studio list didn’t refresh. Reload to see the latest status.` }); }
    } catch (error) { setFeedback({ text: errorText(error), error: true }); }
    finally { setBusy(false); }
  }
  async function discard() {
    setConfirm(null); setBusy(true);
    try {
      if (stamp && hasDraft) {
        await discardDocument(docKey, stamp);
        const workspace = await loadWorkspace();
        const row = workspace.drafts.find(item => item.key === docKey);
        const restored = row ? inspect(docKey, row.draft).content : defaultDoc(docKey);
        setContent(restored); setSaved(restored); setStamp(row?.updated_at ?? null); setChecked(false);
        await refresh();
        setFeedback({ text: 'Draft discarded. The public website hasn’t changed.' });
      } else { setContent(saved); setChecked(false); setFeedback({ text: 'Unsaved changes discarded.' }); }
    } catch (error) { setFeedback({ text: errorText(error), error: true }); }
    finally { setBusy(false); }
  }
  function preview() {
    if (!validate()) return;
    try { openPreview(owner, docKey, prepared.content); }
    catch (error) { setFeedback({ text: errorText(error), error: true }); }
  }

  return <div className="studio-editor">
    <Link to={`/admin/${descriptor.group}`} className="studio-text-link"><ArrowLeft size={15} /> Back to content</Link>
    <div className="studio-heading">
      <div><p className="studio-kicker">Content editor</p><h1>{descriptor.title}</h1><p>{descriptor.description}</p></div>
      <div className="studio-edition"><span className="studio-badge" data-state={status}>{dirty ? 'Unsaved changes' : status}</span>{live && <small>Live since {formatDate(live.published_at)}</small>}</div>
    </div>
    <div className="studio-editor__layout">
      <section className="studio-panel studio-editor__fields" aria-label="Editorial fields">
        <fieldset disabled={blocked}><Fields docKey={docKey} value={content} onChange={setContent} issues={checked ? prepared.issues : []} media={workspace.media} refresh={refresh} onUploading={setUploading} /></fieldset>
      </section>
      <aside className="studio-panel studio-editor__publish" aria-label="Publication controls">
        <div className="studio-kicker">Publication</div>
        <h2>Review before going live.</h2>
        <p>Preview opens the real website in a private tab. Saving a draft doesn’t change the public site.</p>
        <button className="studio-button" disabled={blocked} onClick={preview}><ExternalLink size={16} /> Preview</button>
        <button className="studio-button" disabled={blocked || !dirty} onClick={() => void save(false)}><Save size={16} /> Save draft</button>
        <button className="studio-button studio-primary" disabled={blocked || (!dirty && !hasDraft)} onClick={() => { if (validate()) setConfirm('publish'); }}><Send size={16} /> Publish</button>
        <button className="studio-text-link" disabled={blocked || (!dirty && !hasDraft)} onClick={() => setConfirm('discard')}><RotateCcw size={14} /> Discard draft</button>
        {blocked && <p role="status">{uploading ? 'Uploading media…' : 'Updating…'}</p>}
        {!blocked && feedback && <p role={feedback.error ? 'alert' : 'status'} className={feedback.error ? 'studio-error' : 'studio-feedback'}>{feedback.text}</p>}
      </aside>
    </div>
    {confirm && <Confirm what={confirm} title={descriptor.title} cancel={() => setConfirm(null)} proceed={() => confirm === 'publish' ? void save(true) : void discard()} />}
  </div>;
}

import * as Dialog from '@radix-ui/react-dialog';
function Confirm({ what, title, cancel, proceed }: { what: 'publish' | 'discard'; title: string; cancel: () => void; proceed: () => void }) {
  const publish = what === 'publish';
  return <Dialog.Root open onOpenChange={value => { if (!value) cancel(); }}><Dialog.Portal>
    <Dialog.Overlay className="studio-overlay" />
    <Dialog.Content className="studio studio-dialog">
      <Dialog.Title>{publish ? 'Publish this edition?' : 'Discard your changes?'}</Dialog.Title>
      <Dialog.Description>{publish ? `${title} will update on the public site. Other drafts will not be published.` : `${title} will return to the current public version. This will not change what visitors see.`}</Dialog.Description>
      <div className="studio-actions"><Dialog.Close asChild><button className="studio-button">Cancel</button></Dialog.Close><button className="studio-button studio-primary" onClick={proceed}>{publish ? 'Publish now' : 'Discard changes'}</button></div>
    </Dialog.Content>
  </Dialog.Portal></Dialog.Root>;
}