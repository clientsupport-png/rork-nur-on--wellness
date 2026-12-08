import { useEffect, useId, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Film, Image, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { signPaths, uploadMedia, errorText, type Media } from '@/cms/editor-api';
import { anchors, catalog, fieldLimit, httpsUrl, isLocked, isOptional, wildcard, type ContentKey, type Doc, type Value } from '@/cms/registry';
import { HOUR_PLAYBACK } from '@/content/hourFilm';
import { aboutImage, conceptSources, contactImage, doorImages, environmentImages, founderImages, hourImages, journalImages, peopleImages, type ConceptImage } from '@/content/imagery';
import { journalPosts } from '@/content/journal';
import { DETAIL_LABELS } from '@/content/services';
import { gatewayImages, revealImage, serviceVisuals } from '@/content/home';
import { popularCardIds } from '@/content/popularServices';
import { CONCERN_GROUPS, e3Catalogue } from '@/edition3/data';
import { e3AboutSymbolBackdrop, e3CategoryCovers, e3JournalHeroImage, e3PopularImages, e3ServicePhoto } from '@/edition3/e3ServiceMedia';

const names: Record<string, string> = {
  href: 'Link destination', exploreHref: 'Explore button destination', url: 'Image URL', alt: 'Alternative text', focus: 'Image focus', concept: 'Concept imagery',
  videoUrl: 'Video clip', poster: 'Video poster image', marqueeItems: 'Scrolling marquee items',
  intro: 'Introduction', line: 'Supporting copy', title: 'Headline', descriptor: 'Descriptor', name: 'Name', bookLabel: 'Booking button',
  positioning: 'Supporting line', label: 'Label', cta: 'Call to action', canonical: 'Canonical URL', socialImage: 'Social image URL',
  socialTitle: 'Social title', socialDescription: 'Social description', pending: 'Pre-launch footnote', clinician: 'Clinician-led · assessment required',
  bodyText: 'Article body (use ## for headings, > for notes)', dek: 'Article summary', q: 'Question', a: 'Answer',
  phoneDisplay: 'Phone number display', whatsAppLabel: 'WhatsApp button label', mapCta: 'Map button label',
  heroImage: 'Page banner image', symbolImage: 'Symbol feature image', scatterImage: 'Philosophy collage image', formBackdrop: 'Form backdrop image',
  ...DETAIL_LABELS,
};
export function fieldName(value: string) {
  return names[value] ?? value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
}
const mediaObject = (value: Doc) => typeof value.url === 'string' && typeof value.alt === 'string' && typeof value.focus === 'string' && typeof value.concept === 'boolean';
function display(value: Value, backup: string): string {
  if (typeof value === 'string') return value.slice(0, 72) || backup;
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const candidate = value.title || value.name || value.label || value.q || value.word || value.eyebrow;
    if (typeof candidate === 'string' && candidate) return candidate.slice(0, 72);
  }
  return backup;
}

type OriginalPhoto = ConceptImage | string;

const storyPosters: Record<string, OriginalPhoto> = {
  'cards.0.image': '/images/editorial-hour-1-v1.webp',
  'cards.1.image': '/images/editorial-hour-2-v1.webp',
  'cards.2.image': '/images/deck-treatment-blush-sm.webp',
  'cards.3.image': '/images/editorial-hour-3-v1.webp',
  'cards.4.image': '/images/editorial-hour-4-v1.webp',
  'cards.5.image': '/images/begin_conversation_warm-sm.webp',
};

const servicesPagePhotos: Record<string, OriginalPhoto> = {
  heroImage: e3CategoryCovers['facials-peels'],
  ...Object.fromEntries(
    e3Catalogue.flatMap((area, ci) => [
      [`categories.${ci}.cover`, e3CategoryCovers[area.id]],
      ...area.services.map((svc, si) => [`categories.${ci}.services.${si}.image`, e3ServicePhoto(svc.slug)] as const),
    ]),
  ),
};

const concernsPagePhotos: Record<string, OriginalPhoto> = {
  heroImage: hourImages.experience,
  ...Object.fromEntries(
    CONCERN_GROUPS.flatMap((group, gi) =>
      group.concerns.map((item, ci) => [`groups.${gi}.concerns.${ci}.image`, item.image] as const),
    ),
  ),
};

const loungeGalleryKeys = ['arrival', 'treatment', 'recovery', 'studio', 'corridor', 'detail'] as const;

const photoSources: Partial<Record<ContentKey, Record<string, OriginalPhoto>>> = {
  hero: { poster: '/images/editorial-hero-v1.webp' },
  gateways: { ...gatewayImages, roomImage: revealImage },
  about: { image: aboutImage },
  founder: Object.fromEntries(founderImages.map((image, index) => [`profiles.${index}.image`, image])),
  'popular-services': Object.fromEntries(popularCardIds.map(id => [`cards.${id}.image`, e3PopularImages[id]])),
  'service-panels': Object.fromEntries(Object.entries(serviceVisuals).map(([letter, panel]) => [`panels.${letter}.image`, panel.image])),
  doors: doorImages,
  hour: { ...hourImages, poster: '/images/editorial-hour-1-v1.webp' },
  environment: environmentImages,
  stories: storyPosters,
  people: peopleImages,
  journal: journalImages,
  contact: { image: contactImage },
  'about-page': { heroImage: aboutImage, symbolImage: e3AboutSymbolBackdrop, scatterImage: journalImages.petal },
  'services-page': servicesPagePhotos,
  'concerns-page': concernsPagePhotos,
  'lounge-page': {
    heroImage: environmentImages.recovery,
    ...Object.fromEntries(loungeGalleryKeys.map((key, index) => [`gallery.${index}.image`, environmentImages[key]])),
  },
  'journal-page': {
    heroImage: e3JournalHeroImage,
    ...Object.fromEntries(journalPosts.map((post, index) => [`posts.${index}.image`, post.image])),
  },
  'contact-page': { heroImage: peopleImages.consult, formBackdrop: peopleImages.consult },
};

function defaultVideoFor(docKey: ContentKey, path: string): string {
  if (docKey === 'hero' && path === 'videoUrl') return '/videos/hero-opening-v1.mp4';
  if (docKey === 'hour' && path === 'videoUrl') return HOUR_PLAYBACK;
  if (docKey === 'stories' && /^cards\.\d+\.videoUrl$/.test(path)) return HOUR_PLAYBACK;
  return '';
}

function VideoField({ label, original, value, onChange, media, refresh, onUploading }: { label: string; original: string; value: string; onChange: (next: string) => void; media: Media[]; refresh: () => Promise<void>; onUploading: (uploading: boolean) => void }) {
  const uid = useId();
  const [preview, setPreview] = useState<{ for: string; url: string }>();
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState('');
  const stored = value.startsWith('cms-media:');
  const videoMedia = media.filter(item => !item.deleting && item.mime_type.startsWith('video/'));
  const inLibrary = videoMedia.some(item => item.url === value);
  const replacement = stored ? (preview?.for === value ? preview.url : '') : httpsUrl(value) ? value : '';
  const src = replacement || original;

  useEffect(() => {
    if (!stored) return;
    let active = true;
    void signPaths([value.slice('cms-media:'.length)]).then(result => {
      if (active) setPreview({ for: value, url: result[value] ?? '' });
    }).catch(() => undefined);
    return () => { active = false; };
  }, [stored, value]);

  return <fieldset className="studio-photo">
    <legend>{label}</legend>
    <div className="studio-photo__grid">
      <div className="studio-photo__sample" style={{ aspectRatio: '16 / 9' }}>
        {src ? <video key={src} src={src} controls muted playsInline preload="metadata" /> : <span><Film size={22} />No video clip selected</span>}
      </div>
      <div className="studio-fields">
        <label htmlFor={`${uid}-video`}>Choose from library</label>
        <select id={`${uid}-video`} value={inLibrary ? value : ''} onChange={event => onChange(event.currentTarget.value)}>
          <option value="">Original video / custom URL</option>
          {videoMedia.map(item => <option key={item.id} value={item.url}>{item.name}</option>)}
        </select>
        <label className="studio-button studio-upload"><Upload size={15} />{busy ? 'Uploading…' : 'Upload MP4 / WebM'}<input aria-label={`Upload replacement for ${label}`} type="file" accept="video/mp4,video/webm" disabled={busy} onChange={async event => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          input.value = '';
          if (!file) return;
          setBusy(true); onUploading(true); setIssue('');
          try { const item = await uploadMedia(file); onChange(item.url); await refresh(); }
          catch (error) { setIssue(errorText(error)); }
          finally { setBusy(false); onUploading(false); }
        }} /></label>
        {value && <button type="button" className="studio-text-link" onClick={() => onChange('')}><RotateCcw size={14} /> Reset to original video</button>}
        {issue && <p role="alert" className="studio-error">{issue}</p>}
      </div>
    </div>
    <label>Custom video URL <small>Optional direct HTTPS MP4 / WebM address (max 20 MB upload above)</small><input type="url" value={stored ? '' : value} maxLength={4096} placeholder="https://…" onChange={e => onChange(e.target.value)} /></label>
  </fieldset>;
}

function PhotoField({ label, original, value, onChange, media, refresh, onUploading }: { label: string; original?: OriginalPhoto; value: Doc; onChange: (next: Doc) => void; media: Media[]; refresh: () => Promise<void>; onUploading: (uploading: boolean) => void }) {
  const uid = useId();
  const [preview, setPreview] = useState<{ for: string; url: string }>();
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState('');
  const url = String(value.url);
  const stored = url.startsWith('cms-media:');
  const replacement = stored ? (preview?.for === url ? preview.url : '') : httpsUrl(url) ? url : '';
  const originalSrc = !original ? '' : typeof original === 'string' ? original : conceptSources(original).src;
  const aspectRatio = original && typeof original !== 'string' ? `${original.width} / ${original.height}` : undefined;
  const image = replacement || originalSrc;
  const [x = '50', y = '50'] = String(value.focus).replace(/%/g, '').split(' ');
  useEffect(() => {
    if (!stored) return;
    let active = true;
    void signPaths([url.slice('cms-media:'.length)]).then(result => {
      if (active) setPreview({ for: url, url: result[url] ?? '' });
    }).catch(() => undefined);
    return () => { active = false; };
  }, [stored, url]);
  return <fieldset className="studio-photo">
    <legend>{label}</legend>
    <div className="studio-photo__grid">
      <div className="studio-photo__sample" style={{ aspectRatio }}>{image ? <img src={image} alt={String(value.alt)} style={{ objectPosition: String(value.focus) }} referrerPolicy="no-referrer" /> : <span><Image size={22} />Preview unavailable</span>}</div>
      <div className="studio-fields">
        <label htmlFor={`${uid}-media`}>Choose from library</label>
        <select id={`${uid}-media`} value={stored ? url : ''} onChange={event => onChange({ ...value, url: event.currentTarget.value })}>
          <option value="">Original image / custom URL</option>
          {media.filter(item => !item.deleting && item.mime_type.startsWith('image/')).map(item => <option key={item.id} value={item.url}>{item.name}</option>)}
        </select>
        <label className="studio-button studio-upload"><Upload size={15} />{busy ? 'Uploading…' : 'Upload replacement'}<input aria-label={`Upload replacement for ${label}`} type="file" accept="image/webp,image/jpeg,image/png,image/avif,image/gif" disabled={busy} onChange={async event => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          input.value = '';
          if (!file) return;
          setBusy(true); onUploading(true); setIssue('');
          try { const item = await uploadMedia(file); onChange({ ...value, url: item.url }); await refresh(); }
          catch (error) { setIssue(errorText(error)); }
          finally { setBusy(false); onUploading(false); }
        }} /></label>
        {issue && <p role="alert" className="studio-error">{issue}</p>}
      </div>
    </div>
    <label>Custom image URL <small>Optional HTTPS image address</small><input type="url" value={stored ? '' : url} maxLength={4096} placeholder="https://…" onChange={e => onChange({ ...value, url: e.target.value })} /></label>
    <label>Alternative text<input value={String(value.alt)} maxLength={320} onChange={e => onChange({ ...value, alt: e.target.value })} /></label>
    <div className="studio-photo__focus">
      <label>Horizontal focus <output>{x}%</output><input type="range" min={0} max={100} value={x} onChange={e => onChange({ ...value, focus: `${e.target.value}% ${y}%` })} /></label>
      <label>Vertical focus <output>{y}%</output><input type="range" min={0} max={100} value={y} onChange={e => onChange({ ...value, focus: `${x}% ${e.target.value}%` })} /></label>
    </div>
    <label className="studio-check"><input type="checkbox" checked={value.concept === true} onChange={e => onChange({ ...value, concept: e.target.checked })} /> Label as concept imagery</label>
  </fieldset>;
}

interface FieldProps { docKey: ContentKey; label: string; value: Value; path: string; onChange: (value: Value) => void; issues: string[]; media: Media[]; refresh: () => Promise<void>; onUploading: (uploading: boolean) => void }
function Field({ docKey, value, path, label, onChange, issues, media, refresh, onUploading }: FieldProps) {
  const id = useId();
  if (isLocked(docKey, path) || catalog[docKey].hidden?.includes(wildcard(path))) return null;
  const child = (name: string, next: Value, title = fieldName(name), change: (value: Value) => void) => <Field key={name} {...{ docKey, issues, media, refresh, onUploading }} path={path ? `${path}.${name}` : name} label={title} value={next} onChange={change} />;
  if (typeof value === 'boolean') return <label className="studio-check"><input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} />{label}</label>;
  if (typeof value === 'string') {
    if (path === 'videoUrl' || path.endsWith('.videoUrl')) {
      return <VideoField label={label} original={defaultVideoFor(docKey, path)} value={value} onChange={onChange} media={media} refresh={refresh} onUploading={onUploading} />;
    }
    const invalid = issues.includes(path);
    const long = (docKey === 'footer' && path === 'visit.0.value') || /(?:^|\.)(manifesto|closing)\.\d+$|(?:^|\.)(bodyText|detail|intro|dek|summary|blurb|footnote|subtitle|ethosCopy|symbolCopy|hourLead|bannerBody|scatterBody|scatterAside|editorialNote|draftNote|foundersLead|body|a|line|description|Description|voice|positioning|notice|Notice|copy|experience|lead|note|pending|involves|expect|consultation|practitioner)$/.test(path);
    const rows = path.endsWith('bodyText') ? 8 : /(?:copy|symbolCopy|ethosCopy|manifesto)$/i.test(path) ? 4 : 2;
    const props = { id, value, maxLength: fieldLimit(path), 'aria-invalid': invalid || undefined, 'aria-describedby': invalid ? `${id}-issue` : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(e.target.value) };
    return <div className="studio-field">
      <label htmlFor={id}>{label}{isOptional(docKey, path) && <small>Optional</small>}</label>
      {path === 'exploreHref' ? <select {...props}>{anchors.map(anchor => <option key={anchor}>{anchor}</option>)}</select> : long ? <textarea {...props} rows={rows} /> : <input {...props} />}
      {invalid && <small className="studio-error" id={`${id}-issue`}>{/(?:href|canonical|socialImage|videoUrl)$/i.test(path) ? 'Enter a supported link.' : 'Enter a value within the field limit.'}</small>}
    </div>;
  }
  if (Array.isArray(value)) {
    const repeat = catalog[docKey].lists?.[wildcard(path)];
    const move = (from: number, to: number) => { const next = [...value]; next.splice(to, 0, ...next.splice(from, 1)); onChange(next); };
    const verse = path.endsWith('title') || path.endsWith('closing') || path.endsWith('manifesto');
    return <fieldset className="studio-list"><legend>{label}</legend>
      {value.map((item, index) => {
        const rowTitle = display(item, `${repeat?.label ?? 'Item'} ${index + 1}`);
        const field = child(String(index), item, verse ? `Line ${index + 1}` : typeof item === 'string' ? `${repeat?.label ?? label} ${index + 1}` : rowTitle, next => onChange(value.map((v, n) => n === index ? next : v)));
        const complex = typeof item === 'object';
        const actions = repeat ? <div className="studio-row-actions">
          <button type="button" className="studio-icon" aria-label={`Move ${rowTitle} up`} disabled={!index} onClick={() => move(index, index - 1)}><ArrowUp size={14} /></button>
          <button type="button" className="studio-icon" aria-label={`Move ${rowTitle} down`} disabled={index === value.length - 1} onClick={() => move(index, index + 1)}><ArrowDown size={14} /></button>
          <button type="button" className="studio-icon studio-danger" aria-label={`Remove ${rowTitle}`} onClick={() => onChange(value.filter((_, n) => n !== index))}><Trash2 size={14} /></button>
        </div> : null;
        return <div className="studio-list__row" key={index}>
          {complex ? <details className="studio-disclosure"><summary><span>{rowTitle}</span><ChevronDown size={15} /></summary><div className="studio-disclosure__body">{field}</div></details> : field}
          {actions}
        </div>;
      })}
      {repeat && <button type="button" className="studio-button" disabled={value.length >= repeat.max} onClick={() => onChange([...value, structuredClone(repeat.item)])}><Plus size={15} /> Add {repeat.label.toLowerCase()}</button>}
    </fieldset>;
  }
  if (mediaObject(value)) return <PhotoField label={label} original={photoSources[docKey]?.[path] ?? photoSources[docKey]?.[path.split('.').pop() ?? '']} {...{ value, onChange, media, refresh, onUploading }} />;
  return <div className="studio-fields">{Object.entries(value).map(([key, item]) => {
    const edit = child(key, item, undefined, next => onChange({ ...value, [key]: next }));
    if (path !== '' || typeof item !== 'object' || Array.isArray(item) || mediaObject(item)) return edit;
    return <details className="studio-disclosure" key={key}><summary><span>{fieldName(key)}</span><ChevronDown size={15} /></summary><div className="studio-disclosure__body">{edit}</div></details>;
  })}</div>;
}
export function Fields({ docKey, value, onChange, issues, media, refresh, onUploading }: Omit<FieldProps, 'label' | 'path' | 'value' | 'onChange'> & { value: Doc; onChange: (doc: Doc) => void }) {
  return <Field {...{ docKey, value, issues, media, refresh, onUploading }} path="" label="Content" onChange={value => onChange(value as Doc)} />;
}