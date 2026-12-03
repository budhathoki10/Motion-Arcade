import { createHmac, randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { createNotifier } from '@kushal_b/devnotify';

// Vercel supplies x-forwarded-for. Never accept an IP from the request body.
export function visitorKey(ip, secret) {
  return `kinecade:visitor:${createHmac('sha256', secret).update(ip).digest('hex')}`;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const origin = process.env.VISIT_SITE_ORIGIN;
  if (!origin || req.headers.origin !== origin) return res.status(403).end();
  const {
    DISCORD_WEBHOOK_URL,
    UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN,
    VISIT_HASH_SECRET,
  } = process.env;
  if (
    !DISCORD_WEBHOOK_URL ||
    !UPSTASH_REDIS_REST_URL ||
    !UPSTASH_REDIS_REST_TOKEN ||
    !VISIT_HASH_SECRET ||
    process.env.VERCEL !== '1'
  )
    return res.status(204).end();
  const ip = String(req.headers['x-forwarded-for'] || '')
    .split(',')[0]
    .trim();
  if (!isIP(ip)) return res.status(204).end();
  const redis = async (...command) => {
    const response = await fetch(UPSTASH_REDIS_REST_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${UPSTASH_REDIS_REST_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error('Visitor store unavailable');
    const data = await response.json();
    if (data.error) throw new Error('Visitor store command failed');
    return data.result;
  };
  const key = visitorKey(ip, VISIT_HASH_SECRET);
  const claim = randomUUID();
  let notifier;
  try {
    // Atomic claim across instances; retain successful visitor keys until manually cleared.
    if (!(await redis('SET', key, claim, 'NX'))) return res.status(204).end();
    notifier = createNotifier({
      project: 'Kinecade',
      providers: { discord: { webhookUrl: DISCORD_WEBHOOK_URL } },
    });
    const result = await notifier.custom({
      title: 'New visitor',
      fields: { IP: ip, Site: origin },
    });
    if (result.status !== 'delivered') throw new Error('Notification failed');
    return res.status(204).end();
  } catch {
    // Release only our own claim so a subsequent visit can retry delivery.
    await redis(
      'EVAL',
      "if redis.call('GET',KEYS[1]) == ARGV[1] then return redis.call('DEL',KEYS[1]) end return 0",
      '1',
      key,
      claim,
    ).catch(() => {});
    return res.status(503).end();
  } finally {
    await notifier?.close();
  }
}
