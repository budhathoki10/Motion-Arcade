import { onCLS, onINP, onLCP } from 'web-vitals';
import type { Metric } from 'web-vitals';
import { publicRoutes, routePath } from './metadata';

// Volatile measurements only: no request, storage, identifier, URL query, player
// data or biometric data. A future collector requires a separate privacy review.
export function metricDetail(metric: Pick<Metric, 'name' | 'value' | 'rating'>, pathname: string) {
  const path = routePath(pathname);
  return {
    name: metric.name,
    value: Math.round(metric.value * 1000) / 1000,
    rating: metric.rating,
    route: publicRoutes.includes(path) ? path : '/local',
  };
}
export function observeVitals() {
  const route = location.pathname;
  const report = (metric: Metric) =>
    window.dispatchEvent(
      new CustomEvent('kinecade:web-vital', {
        detail: metricDetail(metric, route),
      }),
    );
  onCLS(report);
  onINP(report);
  onLCP(report);
}
