import { useEffect, useId, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Image, Plus, Trash2, Upload } from 'lucide-react';
import { signPaths, uploadMedia, errorText, type Media } from '@/cms/editor-api';
import { anchors, catalog, fieldLimit, httpsUrl, isLocked, isOptional, wildcard, type ContentKey, type Doc, type Value } from '@/cms/registry';
import { aboutImage, conceptSources, contactImage, doorImages, environmentImages, founderImages, hourImages, journalImages, peopleImages, type ConceptImage } from '@/content/imagery';
import { DETAIL_LABELS } from '@/content/services';
import { gatewayImages, revealImage, serviceVisuals } from '@/content/home';
import { popularCardIds, popularServices } from '@/content/popularServices';

const names: Record<string, string> = {
  href: 'Link destination', exploreHref: 'Explore button destination', url: 'Image URL', alt: 'Alternative text', focus: 'Image focus', concept: 'Concept imagery',
  intro: 'Introduction', line: 'Supporting copy', title: 'Headline', descriptor: 'Descriptor', name: 'Name', bookLabel: 'Booking button',
  positioning: 'Supporting line', label: 'Label', cta: 'Call to action', canonical: 'Canonical URL', socialImage: 'Social image URL',
  socialTitle: 'Social title', socialDescription: 'Social description', pending: 'Pre-launch footnote', clinician: 'Clinician-led · assessment required',
  ...DETAIL_LABELS,
};
export function fieldName(value: string) {
  return names[value] ?? value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
}
const mediaObject = (value: Doc) => typeof value.url === 'string' && typeof value.alt === 'string' && typeof value.focus === 'string' && typeof value.concept === 'boolean';
function display(value: Value, backup: string): string {
  if (typeof value === 'string') return value.slice(0, 72) || backup;
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const candidate = value.name || value.label || value.word;
    if (typeof candidate === 'string' && candidate) return candidate.slice(0, 72);
  }
  return backup;
}

const photoSources: Partial<Record<ContentKey, Record<string, ConceptImage>>> = {
  gateways: { ...gatewayImages, roomImage: revealImage },
  about: { image: aboutImage },
  founder: Object.fromEntries(founderImages.map((image, index) => [`profiles.${index}.image`, image])),
  'popular-services': Object.fromEntries(popularCardIds.map(id => [`cards.${id}.image`, popularServices[id].image])),
  'service-panels': Object.fromEntries(Object.entries(serviceVisuals).map(([letter, panel]) => [`panels.${letter}.image`, panel.image])),
  doors: doorImages, hour: hourImages, environment: environmentImages, people: peopleImages, journal: journalImages, contact: { image: contactImage },
};

function PhotoField({ label, original, value, onChange, media, refresh, onUploading }: { label: string; original?: ConceptImage; value: Doc; onChange: (next: Doc) => void; media: Media[]; refresh: () => Promise<void>; onUploading: (uploading: boolean) => void }) {
  const uid = useId();
  const [preview, setPreview] = useState<{ for: string; url: string }>();
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState('');
  const url = String(value.url);
  const stored = url.startsWith('cms-media:');
  const replacement = stored ? (preview?.for === url ? preview.url : '') : httpsUrl(url) ? url : '';
  const image = replacement || (original ? conceptSources(original).src : '');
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
      <div className="studio-photo__sample" style={{ aspectRatio: original ? `${original.width} / ${original.height}` : undefined }}>{image ? <img src={image} alt={String(value.alt)} style={{ objectPosition: String(value.focus) }} referrerPolicy="no-referrer" /> : <span><Image size={22} />Preview unavailable</span>}</div>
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
    const invalid = issues.includes(path);
    const long = (docKey === 'footer' && path === 'visit.0.value') || /(?:^|\.)(manifesto|closing)\.\d+$|(?:line|description|Description|voice|positioning|notice|Notice|copy|experience|lead|note|pending|involves|expect|consultation|practitioner)$/.test(path);
    const props = { id, value, maxLength: fieldLimit(path), 'aria-invalid': invalid || undefined, 'aria-describedby': invalid ? `${id}-issue` : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(e.target.value) };
    return <div className="studio-field">
      <label htmlFor={id}>{label}{isOptional(docKey, path) && <small>Optional</small>}</label>
      {path === 'exploreHref' ? <select {...props}>{anchors.map(anchor => <option key={anchor}>{anchor}</option>)}</select> : long ? <textarea {...props} rows={path.includes('manifesto') ? 3 : 2} /> : <input {...props} />}
      {invalid && <small className="studio-error" id={`${id}-issue`}>{/(?:href|canonical|socialImage)$/i.test(path) ? 'Enter a supported link.' : 'Enter a value within the field limit.'}</small>}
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