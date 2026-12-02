/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_SEO_CONFIG: import('./seo/config').SeoConfiguration;
}
