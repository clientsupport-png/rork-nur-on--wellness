import { useEffect } from 'react';
import { useContent, usePreview } from './public';
import { brand, loungeDetails } from '@/content/brand';

export function Metadata() {
  const seo = useContent('seo');
  const hero = useContent('hero');
  const footer = useContent('footer');
  const preview = usePreview();
  useEffect(() => {
    const restore: (() => void)[] = [];
    const previous = document.title;
    document.title = preview ? `Preview · ${seo.title}` : seo.title;
    restore.push(() => { document.title = previous; });
    function meta(attr: 'name' | 'property', name: string, value: string) {
      const existing = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
      if (!value && !existing) return;
      const element = existing ?? document.createElement('meta');
      const before = element.getAttribute('content');
      element.setAttribute(attr, name);
      element.content = value;
      if (!existing) document.head.append(element);
      restore.push(() => { if (!existing) element.remove(); else element.content = before ?? ''; });
    }
    meta('name', 'description', seo.description);
    meta('property', 'og:title', seo.socialTitle);
    meta('property', 'og:description', seo.socialDescription);
    meta('property', 'og:image', seo.socialImage);
    if (seo.socialImage) {
      meta('name', 'twitter:card', 'summary_large_image');
      meta('name', 'twitter:image', seo.socialImage);
    }
    if (seo.canonical && !preview) {
      const canonical = document.createElement('link');
      canonical.rel = 'canonical'; canonical.href = seo.canonical;
      document.head.append(canonical);
      meta('property', 'og:url', seo.canonical);
      restore.push(() => canonical.remove());
    }
    const schema = document.head.querySelector('script[type="application/ld+json"]');
    if (schema) {
      const previousSchema = schema.textContent;
      schema.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'HealthAndBeautyBusiness', name: brand.name,
        alternateName: `${brand.name} ${hero.descriptor}`, slogan: footer.tagline, description: seo.socialDescription,
        email: loungeDetails.email, telephone: loungeDetails.phoneDisplay,
        address: { '@type': 'PostalAddress', addressLocality: footer.location, addressCountry: 'IN' } }).replace(/</g, '\\u003c');
      restore.push(() => { schema.textContent = previousSchema; });
    }
    return () => restore.reverse().forEach(fn => fn());
  }, [seo, hero, footer, preview]);
  return null;
}