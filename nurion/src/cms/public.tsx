import { createContext, useContext, useEffect, useState, type ImgHTMLAttributes, type ReactNode } from 'react';
import { conceptSources, type ConceptImage } from '@/content/imagery';
import { cmsKey, cmsReady, cmsUrl, mediaBucket } from './config';
import { assetRefs, defaults, inspect, isKey, type ContentKey, type Doc, type MediaSlot, type SiteContent } from './registry';

export type Snapshots = Partial<Record<ContentKey, Doc>>;
export type SignedAssets = Record<string, string>;
export interface Edition { content: Snapshots; assets: SignedAssets; preview?: boolean }
const base: Edition = { content: {}, assets: {} };
const EditionContext = createContext<Edition>(base);
const headers = { apikey: cmsKey };

function storageLink(fragment: string): string | undefined {
  try {
    const url = new URL(fragment.startsWith('/object/') ? `/storage/v1${fragment}` : fragment, cmsUrl);
    if (url.origin === new URL(cmsUrl).origin && url.pathname.startsWith(`/storage/v1/object/sign/${mediaBucket}/`)) return url.href;
  } catch { /* a missing or invalid link uses the baked image */ }
}

export async function fetchEdition(signal: AbortSignal): Promise<Edition> {
  if (!cmsReady) return base;
  const res = await fetch(`${cmsUrl}/rest/v1/cms_published?select=key,content`, { headers, signal, cache: 'no-store' });
  if (!res.ok) throw new Error('Published content unavailable');
  const rows: { key: string; content: unknown }[] = await res.json();
  const content: Snapshots = {};
  for (const row of rows) if (isKey(row.key)) content[row.key] = inspect(row.key, row.content).content;
  const paths = [...new Set(assetRefs(content))].map(ref => ref.slice('cms-media:'.length));
  const assets: SignedAssets = {};
  if (paths.length) {
    try {
      const signed = await fetch(`${cmsUrl}/storage/v1/object/sign/${mediaBucket}`, {
        method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, signal,
        body: JSON.stringify({ paths, expiresIn: 21600 }),
      });
      if (signed.ok) {
        for (const entry of await signed.json() as { path: string; signedURL?: string }[]) {
          const url = entry.signedURL && storageLink(entry.signedURL);
          if (url) assets[`cms-media:${entry.path}`] = url;
        }
      }
    } catch { /* Text is still usable if only storage is unavailable. */ }
  }
  return { content, assets };
}

export function EditionProvider({ edition, children }: { edition: Edition; children: ReactNode }) {
  return <EditionContext.Provider value={edition}>{children}</EditionContext.Provider>;
}

/** Resolve live copy before measuring or splitting text; an offline site still uses the bundled edition. */
export function PublishedEdition({ children }: { children: ReactNode }) {
  const [edition, setEdition] = useState<Edition | null>(cmsReady ? null : base);
  useEffect(() => {
    if (!cmsReady) return;
    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1400);
    void fetchEdition(controller.signal).catch(() => base).then(result => { if (active) setEdition(result); }).finally(() => clearTimeout(timer));
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, []);
  return edition ? <EditionProvider edition={edition}>{children}</EditionProvider> : null;
}

export function useContent<K extends ContentKey>(key: K): SiteContent[K] {
  return (useContext(EditionContext).content[key] ?? defaults[key]) as SiteContent[K];
}
export const usePreview = () => !!useContext(EditionContext).preview;
export function useMediaUrl(slot: MediaSlot): string | undefined {
  const edition = useContext(EditionContext);
  return slot.url.startsWith('cms-media:') ? edition.assets[slot.url] : slot.url || undefined;
}
export function useVideoUrl(videoUrl: string | undefined, fallback: string): string {
  const edition = useContext(EditionContext);
  if (!videoUrl) return fallback;
  if (videoUrl.startsWith('cms-media:')) return edition.assets[videoUrl] || fallback;
  return videoUrl;
}
export function SiteImage({ image, slot, style, ...props }: { image: ConceptImage; slot: MediaSlot } & Omit<ImgHTMLAttributes<HTMLImageElement>, 'slot'>) {
  const fallback = conceptSources(image);
  const replacement = useMediaUrl(slot);
  const [failed, setFailed] = useState<string>();
  const resolved = replacement && replacement !== failed ? replacement : undefined;
  const fallbackActive = !!slot.url && !resolved;
  const concept = resolved ? slot.concept : image.concept !== false;
  return <img {...fallback} srcSet={resolved ? undefined : fallback.srcSet} src={resolved ?? fallback.src}
    data-concept={concept || undefined}
    alt={fallbackActive ? fallback.alt : concept ? `Concept image: ${slot.alt}` : slot.alt}
    style={{ ...style, objectPosition: fallbackActive ? image.focus : slot.focus }}
    onError={resolved ? () => setFailed(resolved) : undefined} {...props} />;
}