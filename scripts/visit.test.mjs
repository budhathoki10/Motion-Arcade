import { test } from 'node:test';
import assert from 'node:assert/strict';
import handler, { visitorKey } from '../api/visit.mjs';

test('sends through devnotify once per IP across requests', async () => {
  Object.assign(process.env, {
    VERCEL: '1',
    VISIT_SITE_ORIGIN: 'https://example.com',
    VISIT_HASH_SECRET: 'test-secret',
    UPSTASH_REDIS_REST_URL: 'https://redis.example.com',
    UPSTASH_REDIS_REST_TOKEN: 'test',
    DISCORD_WEBHOOK_URL:
      'https://discord.com/api/webhooks/123456789012345678/abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdef',
  });
  const original = globalThis.fetch;
  const seen = new Set();
  let deliveries = 0;
  globalThis.fetch = async (url, options) => {
    if (String(url).includes('redis.example.com')) {
      const [, key] = JSON.parse(options.body);
      const result = seen.has(key) ? null : 'OK';
      seen.add(key);
      return Response.json({ result });
    }
    deliveries++;
    return new Response(null, { status: 204 });
  };
  try {
    for (const ip of ['203.0.113.1', '203.0.113.1', '203.0.113.2']) {
      const res = {
        code: 0,
        setHeader() {},
        status(code) {
          this.code = code;
          return this;
        },
        end() {},
      };
      await handler(
        {
          method: 'POST',
          headers: { origin: 'https://example.com', 'x-forwarded-for': ip },
        },
        res,
      );
      assert.equal(res.code, 204);
    }
    assert.equal(deliveries, 2);
  } finally {
    globalThis.fetch = original;
  }
});

test('visitor keys are deterministic, secret-dependent and hide raw IPs', () => {
  const key = visitorKey('203.0.113.1', 'secret-a');
  assert.equal(key, visitorKey('203.0.113.1', 'secret-a'));
  assert.notEqual(key, visitorKey('203.0.113.1', 'secret-b'));
  assert.ok(!key.includes('203.0.113.1'));
});

test('rejects foreign origins and ignores body-supplied IPs without network requests', async () => {
  process.env.VISIT_SITE_ORIGIN = 'https://example.com';
  const response = () => ({
    code: 0,
    setHeader() {},
    status(code) {
      this.code = code;
      return this;
    },
    end() {},
  });
  const foreign = response();
  await handler({ method: 'POST', headers: { origin: 'https://other.com' } }, foreign);
  assert.equal(foreign.code, 403);
  const valid = response();
  await handler(
    { method: 'POST', headers: { origin: 'https://example.com' }, body: { ip: '203.0.113.1' } },
    valid,
  );
  assert.equal(valid.code, 204);
});
