import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-600.css';
import '@fontsource/space-grotesk/latin-700.css';
import './styles.css';
import './refinement.css';
import App from './App';
const element = (
  <StrictMode>
    <App />
  </StrictMode>
);
const root = document.getElementById('root')!;
if (root.hasChildNodes()) hydrateRoot(root, element);
else createRoot(root).render(element);

// No credentials or IP lookup in the browser; notification failures never block play.
if (import.meta.env.PROD) {
  void fetch('/api/visit', { method: 'POST', credentials: 'omit' }).catch(() => {});
}

if (import.meta.env.VITE_SEO_CONFIG.measureVitals) {
  void import('./seo/monitoring').then(({ observeVitals }) => observeVitals());
}
