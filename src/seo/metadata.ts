import { games } from '../data/games';
import { brand, escapeHtml, privateRoutes, serializeSchema, siteOrigin } from './config';
import type { SeoConfiguration } from './config';
import { gameGuides } from './content';
export { siteOrigin } from './config';

export const faqs = [
  {
    question: 'What is Kinecade?',
    answer:
      'Kinecade is a free desktop browser arcade with ten original games controlled by hand gestures, facial movements, body poses, and household objects detected through your camera.',
  },
  {
    question: 'Does Kinecade upload camera video?',
    answer:
      'No. MediaPipe processes camera frames locally in your browser. Kinecade does not record or upload video, identify faces, or request microphone access.',
  },
  {
    question: 'Can I play without a webcam?',
    answer:
      'A webcam is required for all ten games. Desktop Chrome and Edge are the current targets. Mouse, touch and keyboard gameplay are not available in this release.',
  },
  {
    question: 'Do I need an account or an AI subscription?',
    answer:
      'No account or paid AI subscription is required. All ten games are free. Scores and preferences are stored in this browser and are not synchronized across devices.',
  },
  {
    question: 'Which browsers support camera games?',
    answer:
      'Recent desktop Chrome and Edge are the primary targets. Camera games require HTTPS or localhost, WebAssembly, and a capable device. Safari, Firefox and mobile gameplay have not been verified for this release.',
  },
  {
    question: 'How do I fix tracking that stops or feels unstable?',
    answer:
      'Use even front lighting, keep the required body parts in frame, and calibrate from a relaxed neutral position. If tracking is lost, gameplay pauses. Reposition yourself and resume once tracking returns.',
  },
];

const pages: Record<string, { title: string; description: string; label: string }> = {
  '/': {
    title: 'Kinecade | Free Webcam & Gesture-Controlled Browser Games',
    description:
      'Play ten free desktop webcam games with your hands, face and body. Camera processing stays on your device. No account, download or AI subscription.',
    label: 'Home',
  },
  '/games': {
    title: 'Free Desktop Webcam Games | Kinecade',
    description:
      'Choose from ten free hand-tracking, face-controlled, body-pose and object-detection games. Find camera controls and instructions for each desktop game.',
    label: 'Games',
  },
  '/how-it-works': {
    title: 'Webcam Game Setup, Controls & Camera Help | Kinecade',
    description:
      'Set up your webcam, verify tracking and calibrate Kinecade controls. Find supported browsers, safe movement tips and fixes for camera permission problems.',
    label: 'How it works',
  },
  '/about': {
    title: 'About Kinecade | A Local Computer Vision Arcade',
    description:
      'Meet Kinecade, an independent project with ten free desktop camera games. Learn how local MediaPipe tracking, PixiJS and browser storage power play.',
    label: 'About',
  },
  '/privacy': {
    title: 'Camera Privacy & Local Data | Kinecade',
    description:
      'Learn what Kinecade stores on your device, how local webcam processing works, when camera access stops and how to delete your scores and settings.',
    label: 'Privacy',
  },
  '/profile': {
    title: 'Local Player Profile | Kinecade',
    description: 'Manage your display name, avatar and progress on this device.',
    label: 'Your profile',
  },
  '/settings': {
    title: 'Camera & Privacy Settings | Kinecade',
    description: 'Set sound, camera, sensitivity, reduced motion and local data preferences.',
    label: 'Settings',
  },
  '/challenges': {
    title: 'Your Daily Challenges | Kinecade',
    description: 'Track local daily game challenges and your progress on this device.',
    label: 'Challenges',
  },
  '/leaderboard': {
    title: 'Personal Leaderboard | Kinecade',
    description: 'Your personal scores and best runs, stored only in this browser.',
    label: 'Leaderboard',
  },
  '/achievements': {
    title: 'Your Achievements | Kinecade',
    description: 'Track 25 gameplay achievements earned on this device.',
    label: 'Achievements',
  },
};

export const publicRoutes = [
  '/',
  '/games',
  '/how-it-works',
  '/about',
  '/privacy',
  ...games.map((g) => `/play/${g.id}`),
];
export const allRoutes = [...publicRoutes, ...privateRoutes, '/404'];
export function routePath(value: string) {
  return value.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
}

export function breadcrumbs(pathname: string) {
  const path = routePath(pathname);
  if (path === '/') return [];
  const game = games.find((g) => path === `/play/${g.id}`);
  return [
    { label: 'Home', path: '/' },
    ...(game ? [{ label: 'Games', path: '/games' }] : []),
    { label: game?.name || pages[path]?.label || 'Page not found', path },
  ];
}

// Keep the string overload for callers that validate a prospective production origin.
export function metadata(
  pathname: string,
  configuration: SeoConfiguration | string = '',
  indexable = false,
) {
  const config =
    typeof configuration === 'string'
      ? { origin: siteOrigin(configuration), indexable }
      : { ...configuration, origin: siteOrigin(configuration.origin) };
  const { origin } = config;
  const path = routePath(pathname);
  const game = games.find((g) => path === `/play/${g.id}`);
  const known = publicRoutes.includes(path);
  const guide = game && gameGuides[game.id];
  const title = game
    ? `${game.name}: Free Webcam ${
        game.id === 'air-slice'
          ? 'Fruit Slicing'
          : game.id === 'head-runner'
            ? 'Racing'
            : game.id === 'finger-shot'
              ? 'Space Shooter'
              : game.id === 'face-fly'
                ? 'Flying'
                : game.id === 'air-box'
                  ? 'Target Training'
                  : game.id === 'pose-rush'
                    ? 'Pose Matching'
                    : game.id === 'air-sketch'
                      ? 'Drawing'
                      : game.id === 'gesture-battle'
                        ? 'Rock Paper Scissors'
                        : game.id === 'object-hunt'
                          ? 'Scavenger Hunt'
                          : 'Reaction'
      } Game | Kinecade`
    : pages[path]?.title || 'Page Not Found | Kinecade';
  const description = guide
    ? `${guide.summary} Play on desktop with local camera processing. No account or subscription.`
    : pages[path]?.description ||
      'This page does not exist. Explore the ten games in the Kinecade library.';
  const canonical = origin && known ? origin + path : '';
  const imagePath = game ? `/social/games/${game.id}.png` : '/social.png';
  const image = origin ? origin + imagePath : imagePath;
  const imageAlt = game
    ? `${game.name} gameplay on Kinecade, controlled by your webcam.`
    : 'Kinecade. Your body is the controller. Ten free desktop webcam games.';
  const schemas: Record<string, unknown>[] = [];
  if (canonical) {
    const publisherId = origin + '/#publisher',
      websiteId = origin + '/#website',
      pageId = canonical + '#webpage';
    const graph: Record<string, unknown>[] = [
      {
        '@type': 'Organization',
        '@id': publisherId,
        name: brand.name,
        url: origin + '/',
        description: brand.description,
        logo: {
          '@type': 'ImageObject',
          url: origin + '/icons/icon-512.png',
          width: 512,
          height: 512,
        },
        sameAs: [brand.repository],
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        name: brand.name,
        url: origin + '/',
        inLanguage: brand.language,
        publisher: { '@id': publisherId },
        description: brand.description,
      },
      {
        '@type':
          path === '/games' ? 'CollectionPage' : path === '/how-it-works' ? 'FAQPage' : 'WebPage',
        '@id': pageId,
        url: canonical,
        name: title,
        description,
        inLanguage: brand.language,
        isPartOf: { '@id': websiteId },
        publisher: { '@id': publisherId },
        dateModified: brand.reviewed,
        ...(path !== '/' ? { breadcrumb: { '@id': canonical + '#breadcrumbs' } } : {}),
        ...(game ? { mainEntity: { '@id': canonical + '#game' } } : {}),
        ...(path === '/how-it-works'
          ? {
              mainEntity: faqs.map((f) => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: { '@type': 'Answer', text: f.answer },
              })),
            }
          : {}),
      },
    ];
    if (path !== '/')
      graph.push({
        '@type': 'BreadcrumbList',
        '@id': canonical + '#breadcrumbs',
        itemListElement: breadcrumbs(path).map((crumb, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: crumb.label,
          item: origin + crumb.path,
        })),
      });
    if (game)
      graph.push({
        '@type': ['VideoGame', 'SoftwareApplication'],
        '@id': canonical + '#game',
        name: game.name,
        description: guide?.summary,
        url: canonical,
        mainEntityOfPage: { '@id': pageId },
        publisher: { '@id': publisherId },
        applicationCategory: 'GameApplication',
        operatingSystem: 'Desktop web browser',
        browserRequirements: 'Webcam, HTTPS, WebAssembly and WebGL; recent desktop Chrome or Edge',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: 0 },
        screenshot: origin + `/game-assets/thumbnails/${game.id}.webp`,
        image,
        gamePlatform: 'Web browser',
      });
    if (path === '/games')
      graph.push({
        '@type': 'ItemList',
        '@id': canonical + '#games',
        name: 'Kinecade games',
        numberOfItems: games.length,
        itemListElement: games.map((g, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: g.name,
          url: `${origin}/play/${g.id}`,
        })),
      });
    schemas.push({ '@context': 'https://schema.org', '@graph': graph });
  }
  return {
    title,
    description,
    canonical,
    robots:
      config.indexable && !!origin && known
        ? 'index, follow, max-image-preview:large'
        : 'noindex, follow',
    image,
    imageAlt,
    schemas,
  };
}

export function headEntries(meta: ReturnType<typeof metadata>, config: SeoConfiguration) {
  const names = {
    description: meta.description,
    robots: meta.robots,
    'twitter:card': 'summary_large_image',
    'twitter:title': meta.title,
    'twitter:description': meta.description,
    'twitter:image': meta.image,
    'twitter:image:alt': meta.imageAlt,
    ...(config.googleVerification ? { 'google-site-verification': config.googleVerification } : {}),
    ...(config.bingVerification ? { 'msvalidate.01': config.bingVerification } : {}),
  };
  const properties = {
    'og:title': meta.title,
    'og:description': meta.description,
    'og:type': 'website',
    'og:site_name': brand.name,
    'og:locale': 'en_US',
    'og:url': meta.canonical,
    'og:image': meta.image,
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:alt': meta.imageAlt,
  };
  return [
    ...Object.entries(names).map(([name, content]) => ({
      attribute: 'name' as const,
      key: name,
      content,
    })),
    ...Object.entries(properties).map(([property, content]) => ({
      attribute: 'property' as const,
      key: property,
      content,
    })),
  ];
}

export function renderHead(meta: ReturnType<typeof metadata>, config: SeoConfiguration) {
  return (
    `<title>${escapeHtml(meta.title)}</title>` +
    headEntries(meta, config)
      .map((tag) => `<meta ${tag.attribute}="${tag.key}" content="${escapeHtml(tag.content)}"/>`)
      .join('') +
    (meta.canonical ? `<link rel="canonical" href="${escapeHtml(meta.canonical)}"/>` : '') +
    meta.schemas
      .map(
        (schema) =>
          `<script type="application/ld+json" data-motion-schema>${serializeSchema(schema)}</script>`,
      )
      .join('')
  );
}
