import { games } from '../data/games';
export const faqs = [
  {
    question: 'What is MotionArcade?',
    answer:
      'MotionArcade is a free browser arcade with ten original games controlled by hand gestures, facial movements, body poses, and household objects detected through your camera.',
  },
  {
    question: 'Does MotionArcade upload camera video?',
    answer:
      'No. MediaPipe processes camera frames locally in your browser. MotionArcade does not record or upload video, identify faces, or request microphone access.',
  },
  {
    question: 'Can I play without a webcam?',
    answer:
      'A webcam is required for all ten games. Desktop Chrome and Edge are the current targets.',
  },
  {
    question: 'Do I need an account or an AI subscription?',
    answer:
      'No account or paid AI subscription is required. Scores and preferences are stored in this browser and are not synchronized across devices.',
  },
  {
    question: 'Which browsers support camera games?',
    answer:
      'Recent desktop Chrome and Edge are the primary targets. Camera games require HTTPS or localhost, WebAssembly, and a capable device. Camera performance on Safari, Firefox, and mobile hardware varies.',
  },
  {
    question: 'How do I fix tracking that stops or feels unstable?',
    answer:
      'Use even front lighting, keep the required body parts in frame, and calibrate from a relaxed neutral position. If tracking is lost, gameplay pauses. Reposition yourself and resume once tracking returns.',
  },
];
export const publicRoutes = [
  '/',
  '/games',
  '/how-it-works',
  '/about',
  '/privacy',
  ...games.map((g) => `/play/${g.id}`),
];
export function siteOrigin(value: string) {
  try {
    const u = new URL(value);
    if (
      u.protocol !== 'https:' ||
      u.username ||
      u.password ||
      u.port ||
      u.pathname !== '/' ||
      u.search ||
      u.hash ||
      /localhost|127\.0\.0\.1|\.(test|invalid|example)$/.test(u.hostname)
    )
      return '';
    return u.origin;
  } catch {
    return '';
  }
}
export function metadata(pathname: string, origin = '', indexable = false) {
  const path = pathname.replace(/\/$/, '') || '/';
  const game = games.find((g) => path === `/play/${g.id}`);
  const pages: Record<string, [string, string]> = {
    '/': [
      'MotionArcade | Free Webcam & Gesture-Controlled Browser Games',
      'Play ten free webcam games with your hands, face and body. Local MediaPipe processing and no account required.',
    ],
    '/games': [
      'Free Desktop Webcam Games | MotionArcade',
      'Explore ten original browser games for hand tracking, face controls, body poses and object detection. Play using local camera tracking on desktop.',
    ],
    '/how-it-works': [
      'How Webcam Games Work, Controls & Camera Help | MotionArcade',
      'Learn how local camera tracking works, which browsers are supported, and how to calibrate hands, face and body controls. No video uploads.',
    ],
    '/about': [
      'About MotionArcade | A Local Computer Vision Arcade',
      'Learn about MotionArcade, ten independent browser games built around local computer vision, original artwork and device-local progress.',
    ],
    '/privacy': [
      'Camera Privacy & Local Data | MotionArcade',
      'How MotionArcade processes camera frames locally, stores scores on your device, stops camera access, and lets you delete local data.',
    ],
    '/profile': [
      'Local Player Profile | MotionArcade',
      'Manage your display name, avatar and progress on this device.',
    ],
    '/settings': [
      'Camera, Controls & Privacy Settings | MotionArcade',
      'Set sound, camera, sensitivity, reduced motion and local data preferences.',
    ],
    '/challenges': [
      'Your Daily Challenges | MotionArcade',
      'Track local daily game challenges and your progress on this device.',
    ],
    '/leaderboard': [
      'Personal Leaderboard | MotionArcade',
      'Your personal scores and best runs, stored only in this browser.',
    ],
    '/achievements': [
      'Your Achievements | MotionArcade',
      'Track 25 gameplay achievements earned on this device.',
    ],
  };
  const [title, description] = game
    ? [
        `${game.name} | Free ${game.category === 'Hands' ? 'Hand Gesture' : game.category === 'Face' ? 'Face-Controlled' : game.category === 'Body' ? 'Body Tracking' : 'Object Detection'} Game | MotionArcade`,
        `${game.description} ${game.instructions} Camera frames are processed locally.`,
      ]
    : (pages[path] ?? [
        'Page Not Found | MotionArcade',
        'This page does not exist. Explore the ten games in the MotionArcade library.',
      ]);
  const known = publicRoutes.includes(path),
    canonical = origin && known ? origin + (path === '/' ? '/' : path) : '';
  const schemas: Record<string, unknown>[] = [];
  if (known) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      description,
      ...(canonical ? { url: canonical } : {}),
    });
    if (game)
      schemas.push({
        '@context': 'https://schema.org',
        '@type': ['VideoGame', 'SoftwareApplication'],
        name: game.name,
        description,
        applicationCategory: 'GameApplication',
        operatingSystem: 'Web browser',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        ...(canonical ? { url: canonical } : {}),
      });
    if (path === '/how-it-works')
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      });
    if (path === '/games')
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'MotionArcade games',
        itemListElement: games.map((g, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: g.name,
          ...(origin ? { url: `${origin}/play/${g.id}` } : {}),
        })),
      });
  }
  return {
    title,
    description,
    canonical,
    robots: indexable && known ? 'index, follow, max-image-preview:large' : 'noindex, follow',
    image: origin ? origin + '/social.png' : '/social.png',
    schemas,
  };
}
