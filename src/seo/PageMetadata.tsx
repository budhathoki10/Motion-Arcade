import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { metadata, headEntries } from './metadata';
import { serializeSchema } from './config';
import type { SeoConfiguration } from './config';

export const runtimeSeo: SeoConfiguration = import.meta.env.VITE_SEO_CONFIG;

export function Metadata() {
  const { pathname } = useLocation();
  useEffect(() => {
    const meta = metadata(pathname, runtimeSeo);
    document.title = meta.title;
    for (const tag of headEntries(meta, runtimeSeo)) {
      let element = document.head.querySelector(`meta[${tag.attribute}="${tag.key}"]`);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(tag.attribute, tag.key);
        document.head.append(element);
      }
      element.setAttribute('content', tag.content);
    }
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (meta.canonical) {
      canonical ??= document.createElement('link');
      canonical.rel = 'canonical';
      canonical.href = meta.canonical;
      document.head.append(canonical);
    } else canonical?.remove();
    document.querySelectorAll('script[data-motion-schema]').forEach((node) => node.remove());
    for (const schema of meta.schemas) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.dataset.motionSchema = '';
      script.textContent = serializeSchema(schema);
      document.head.append(script);
    }
  }, [pathname]);
  return null;
}
