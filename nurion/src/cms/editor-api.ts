import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { cmsKey, cmsReady, cmsUrl, mediaBucket } from './config';
import { assetRefs, httpsUrl, type ContentKey, type Doc } from './registry';
import type { SignedAssets } from './public';

export const client = cmsReady ? createClient<Database>(cmsUrl, cmsKey, { auth: { detectSessionInUrl: false, storageKey: 'nurion-cms-auth' } }) : null;
export const db = () => { if (!client) throw new Error('Supabase is not configured.'); return client; };
export type Media = Database['public']['Tables']['cms_media']['Row'];
export type Draft = Pick<Database['public']['Tables']['cms_documents']['Row'], 'key' | 'draft' | 'updated_at'>;
export type Live = Pick<Database['public']['Tables']['cms_published']['Row'], 'key' | 'content' | 'published_at'>;
export type Activity = Pick<Database['public']['Tables']['cms_activity']['Row'], 'id' | 'action' | 'subject' | 'created_at'>;
export const errorText = (cause: unknown) => cause && typeof cause === 'object' && 'message' in cause ? String(cause.message) : 'Something went wrong. Please try again.';
function dataOrThrow<T>({ data, error }: { data: T; error: unknown }): T { if (error) throw error; return data; }

export async function loadWorkspace(controller = new AbortController()) {
  const { signal } = controller;
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const [drafts, live, activity, media] = await Promise.all([
      db().from('cms_documents').select('key,draft,updated_at').abortSignal(signal),
      db().from('cms_published').select('key,content,published_at').abortSignal(signal),
      db().from('cms_activity').select('id,action,subject,created_at').order('created_at', { ascending: false }).limit(15).abortSignal(signal),
      db().from('cms_media').select('*').order('created_at', { ascending: false }).abortSignal(signal),
    ]);
    if (signal.aborted) throw new Error('The studio did not respond in time. Check your connection and try again.');
    return { drafts: dataOrThrow(drafts) ?? [], live: dataOrThrow(live) ?? [], activity: dataOrThrow(activity) ?? [], media: dataOrThrow(media) ?? [] };
  } finally { clearTimeout(timer); }
}
export type Workspace = Awaited<ReturnType<typeof loadWorkspace>>;
export async function saveDocument(key: ContentKey, content: Doc, publish: boolean, expected: string | null) {
  // SQL accepts null on initial save; the generated RPC type does not model nullable arguments.
  return dataOrThrow(await db().rpc('cms_save', { p_key: key, p_content: content, p_publish: publish, p_expected: expected as string }));
}
export async function discardDocument(key: ContentKey, stamp: string) {
  dataOrThrow(await db().rpc('cms_discard', { p_key: key, p_expected: stamp }));
}

export async function signPaths(paths: string[], seconds = 3600): Promise<SignedAssets> {
  if (!paths.length) return {};
  const data = dataOrThrow(await db().storage.from(mediaBucket).createSignedUrls([...new Set(paths)], seconds));
  return Object.fromEntries((data ?? []).flatMap(item => item.path && item.signedUrl && !item.error ? [[`cms-media:${item.path}`, item.signedUrl]] : []));
}
export async function signPreview(content: Doc) {
  return signPaths(assetRefs(content).map(ref => ref.slice('cms-media:'.length)));
}

const maxBytes = 50 * 1024 * 1024;
const extensions: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/avif': 'avif', 'image/gif': 'gif', 'video/mp4': 'mp4', 'video/webm': 'webm' };
async function optimize(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  if (file.size <= 350_000 && (file.type === 'image/avif' || file.type === 'image/webp')) return file;
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const encoded = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.86));
    return encoded?.type === 'image/webp' && (encoded.size < file.size || scale < 1) ? encoded : file;
  } finally { bitmap.close(); }
}
export async function uploadMedia(file: File, label?: string) {
  if (!Object.prototype.hasOwnProperty.call(extensions, file.type)) throw new Error('Choose a JPEG, PNG, WebP, AVIF, GIF, MP4 or WebM file.');
  if (file.size === 0 || file.size > maxBytes) throw new Error('Choose a file up to 50 MB, or add a hosted video link.');
  const body = await optimize(file);
  const path = `${body.type.startsWith('video/') ? 'videos' : 'images'}/${crypto.randomUUID()}.${extensions[body.type]}`;
  const bucket = db().storage.from(mediaBucket);
  dataOrThrow(await bucket.upload(path, body, { upsert: false, cacheControl: '3600', contentType: body.type }));
  const result = await db().from('cms_media').insert({ name: (label?.trim() || file.name).slice(0, 250), url: `cms-media:${path}`, path, mime_type: body.type, byte_size: body.size }).select().single();
  if (result.error) { await bucket.remove([path]); throw result.error; }
  return result.data;
}
export async function addVideo(name: string, url: string) {
  if (!name.trim() || name.length > 250 || !httpsUrl(url) || url.length > 4096) throw new Error('Enter a name and a valid HTTPS video URL.');
  return dataOrThrow(await db().from('cms_media').insert({ name: name.trim(), url, mime_type: 'video/external' }).select().single());
}
export async function removeMedia(item: Media) {
  dataOrThrow(await db().rpc('cms_delete_media', { p_id: item.id, p_finish: false }));
  if (item.path) dataOrThrow(await db().storage.from(mediaBucket).remove([item.path]));
  dataOrThrow(await db().rpc('cms_delete_media', { p_id: item.id, p_finish: true }));
}