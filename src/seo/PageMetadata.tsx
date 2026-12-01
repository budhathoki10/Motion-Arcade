import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { metadata, siteOrigin } from './metadata';
export function Metadata() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    const origin = siteOrigin(import.meta.env.VITE_SITE_URL || '');
    const meta = metadata(
      pathname,
      origin,
      import.meta.env.PROD && import.meta.env.VITE_INDEXABLE === 'true' && !search,
    );
    document.title = meta.title;
    const set = (selector: string, attributes: Record<string, string>, content: string) => {
      let element = document.head.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
        document.head.append(element);
      }
      element.setAttribute('content', content);
    };
    set('meta[name="description"]', { name: 'description' }, meta.description);
    set('meta[name="robots"]', { name: 'robots' }, meta.robots);
    for (const [key, value] of Object.entries({
      'og:title': meta.title,
      'og:description': meta.description,
      'og:image': meta.image,
      'og:image:width': '1200',
      'og:image:height': '630',
      'og:image:alt': 'MotionArcade. Your body is the controller. Ten free browser games.',
      'og:site_name': 'MotionArcade',
      'og:type': 'website',
      'og:url': meta.canonical,
    }))
      set(`meta[property="${key}"]`, { property: key }, value);
    for (const [key, value] of Object.entries({
      'twitter:card': 'summary_large_image',
      'twitter:title': meta.title,
      'twitter:description': meta.description,
      'twitter:image': meta.image,
      'twitter:image:alt': 'MotionArcade browser arcade',
    }))
      set(`meta[name="${key}"]`, { name: key }, value);
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (meta.canonical) {
      canonical ??= document.createElement('link');
      canonical.rel = 'canonical';
      canonical.href = meta.canonical;
      document.head.append(canonical);
    } else canonical?.remove();
    document.querySelectorAll('script[data-motion-schema]').forEach((n) => n.remove());
    for (const schema of meta.schemas) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.dataset.motionSchema = '';
      script.textContent = JSON.stringify(schema);
      document.head.append(script);
    }
  }, [pathname, search]);
  return null;
}
