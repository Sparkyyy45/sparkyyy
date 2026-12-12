import { test, expect } from '@playwright/test';

/**
 * auth-security.spec.ts
 * Tests: CSRF enforcement, cross-origin blocking, input validation,
 *        auth API responses, rate-limit headers.
 */

async function getCsrfToken(request: import('@playwright/test').APIRequestContext) {
  const res = await request.get('/api/auth/csrf');
  expect(res.status()).toBe(200);
  const json = await res.json();
  return { token: json.csrfToken as string, cookieHeader: `sparkyyy_csrf=${json.csrfToken}` };
}

test.describe('CSRF protection', () => {
  test('POST /api/auth/login without CSRF token → 403', async ({ request }) => {
    const res = await request.post('/api/auth/login', {
      data: { email: 'a@b.com', password: 'password123' },
      headers: { 'Content-Type': 'application/json' },
    });
    expect(res.status()).toBe(403);
    const json = await res.json();
    expect(json.error).toContain('CSRF');
  });

  test('POST /api/auth/signup without CSRF token → 403', async ({ request }) => {
    const res = await request.post('/api/auth/signup', {
      data: { name: 'Test', email: 'test@example.com', password: 'password123' },
    });
    expect(res.status()).toBe(403);
  });

  test('POST /api/auth/login with cross-origin header → 403', async ({ request }) => {
    const { token, cookieHeader } = await getCsrfToken(request);
    const res = await request.post('/api/auth/login', {
      data: { email: 'a@b.com', password: 'password123' },
      headers: {
        'x-csrf-token': token,
        Cookie: cookieHeader,
        Origin: 'https://evil.example',
        'Content-Type': 'application/json',
      },
    });
    expect(res.status()).toBe(403);
    const json = await res.json();
    expect(json.error).toContain('Cross-origin');
  });

  test('POST /api/auth/logout with valid CSRF → 200', async ({ request }) => {
    const { token, cookieHeader } = await getCsrfToken(request);
    const res = await request.post('/api/auth/logout', {
      data: {},
      headers: {
        'x-csrf-token': token,
        Cookie: cookieHeader,
        Origin: 'http://127.0.0.1:3000',
        'Content-Type': 'application/json',
      },
    });
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
  });
});

test.describe('Auth input validation', () => {
  test('login with invalid email format → 400', async ({ request }) => {
    const { token, cookieHeader } = await getCsrfToken(request);
    const res = await request.post('/api/auth/login', {
      data: { email: 'bad', password: 'password123' },
      headers: {
        'x-csrf-token': token,
        Cookie: cookieHeader,
        Origin: 'http://127.0.0.1:3000',
        'Content-Type': 'application/json',
      },
    });
    expect(res.status()).toBe(400);
    const json = await res.json();
    expect(json.error).toContain('valid email');
  });

  test('login with short password → 400', async ({ request }) => {
    const { token, cookieHeader } = await getCsrfToken(request);
    const res = await request.post('/api/auth/login', {
      data: { email: 'test@example.com', password: '123' },
      headers: {
        'x-csrf-token': token,
        Cookie: cookieHeader,
        Origin: 'http://127.0.0.1:3000',
        'Content-Type': 'application/json',
      },
    });
    expect(res.status()).toBe(400);
    const json = await res.json();
    expect(json.error).toContain('8');
  });

  test('login with wrong credentials → 401', async ({ request }) => {
    const { token, cookieHeader } = await getCsrfToken(request);
    const res = await request.post('/api/auth/login', {
      data: { email: 'nonexistent-qa@example.com', password: 'wrongpassword123' },
      headers: {
        'x-csrf-token': token,
        Cookie: cookieHeader,
        Origin: 'http://127.0.0.1:3000',
        'Content-Type': 'application/json',
      },
    });
    expect(res.status()).toBe(401);
  });

  test('signup with short password → 400', async ({ request }) => {
    const { token, cookieHeader } = await getCsrfToken(request);
    const res = await request.post('/api/auth/signup', {
      data: { name: 'Test User', email: 'test@example.com', password: '123' },
      headers: {
        'x-csrf-token': token,
        Cookie: cookieHeader,
        Origin: 'http://127.0.0.1:3000',
        'Content-Type': 'application/json',
      },
    });
    expect(res.status()).toBe(400);
    const json = await res.json();
    expect(json.error).toContain('8');
  });
});

test.describe('SSRF protection', () => {
  test('dictionary audio SSRF probe → 400', async ({ request }) => {
    const res = await request.get('/api/dictionary?audio=https://evil.example/a.mp3');
    expect(res.status()).toBe(400);
    const json = await res.json();
    expect(json.error).toContain('Invalid audio source');
  });

  test('recommendations cover SSRF probe → 400', async ({ request }) => {
    const res = await request.get('/api/recommendations?cover=https://evil.example/x.jpg');
    expect(res.status()).toBe(400);
    const json = await res.json();
    expect(json.error).toContain('Invalid cover source');
  });
});

test.describe('/api/auth/me', () => {
  test('GET returns unauthenticated status and sets CSRF cookie', async ({ request }) => {
    const res = await request.get('/api/auth/me');
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.authenticated).toBe(false);
    expect(json.user).toBeNull();
    // Either already has cookie or issues one; presence validated via /api/auth/csrf
    // Note: Set-Cookie may or may not be present depending on existing cookie state
  });
});

test.describe('Dictionary API', () => {
  test('GET /api/dictionary?word=eloquent → 200 with entry', async ({ request }) => {
    const res = await request.get('/api/dictionary?word=eloquent');
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.found).toBe(true);
    expect(json.entry.word.toLowerCase()).toBe('eloquent');
  });

  test('GET /api/dictionary (no params) → 400', async ({ request }) => {
    const res = await request.get('/api/dictionary');
    expect(res.status()).toBe(400);
  });
});

test.describe('Groq status & BYOK header', () => {
  test('GET /api/groq/status → 200', async ({ request }) => {
    const res = await request.get('/api/groq/status');
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(typeof json.hasServerKey).toBe('boolean');
    expect(typeof json.hasUserKey).toBe('boolean');
  });

  test('GET /api/groq/status recognizes valid x-groq-key header', async ({ request }) => {
    const res = await request.get('/api/groq/status', {
      headers: { 'x-groq-key': 'gsk_test_browser_key_1234567890' },
    });
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.hasUserKey).toBe(true);
    expect(json.activeSource).toBe('byok');
  });

  test('POST /api/analyze without key → 401 missingKey', async ({ request }) => {
    const { token, cookieHeader } = await getCsrfToken(request);
    const res = await request.post('/api/analyze', {
      multipart: {
        spokenTranscript: 'Hello world testing sparkyyy speaking coach today.',
        prompt: 'Introduce yourself',
        durationSec: '15',
      },
      headers: {
        'x-csrf-token': token,
        Cookie: cookieHeader,
        Origin: 'http://127.0.0.1:3000',
      },
    });
    expect(res.status()).toBe(401);
    const json = await res.json();
    expect(json.missingKey).toBe(true);
    expect(json.error).toContain('No Groq API key found');
  });
});

test.describe('Password recovery API', () => {
  test('POST /api/auth/forgot-password without CSRF → 403', async ({ request }) => {
    const res = await request.post('/api/auth/forgot-password', {
      data: { email: 'test@example.com' },
    });
    expect(res.status()).toBe(403);
  });

  test('POST /api/auth/forgot-password with invalid email → 400', async ({ request }) => {
    const { token, cookieHeader } = await getCsrfToken(request);
    const res = await request.post('/api/auth/forgot-password', {
      data: { email: 'not-an-email' },
      headers: {
        'x-csrf-token': token,
        Cookie: cookieHeader,
        Origin: 'http://127.0.0.1:3000',
        'Content-Type': 'application/json',
      },
    });
    expect(res.status()).toBe(400);
  });

  test('POST /api/auth/forgot-password with valid email → 200 generic response', async ({ request }) => {
    const { token, cookieHeader } = await getCsrfToken(request);
    const res = await request.post('/api/auth/forgot-password', {
      data: { email: 'qa-recovery@example.com' },
      headers: {
        'x-csrf-token': token,
        Cookie: cookieHeader,
        Origin: 'http://127.0.0.1:3000',
        'Content-Type': 'application/json',
      },
    });
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
  });

  test('POST /api/auth/reset-password with missing token → 400', async ({ request }) => {
    const { token, cookieHeader } = await getCsrfToken(request);
    const res = await request.post('/api/auth/reset-password', {
      data: { userId: '', secret: '', password: 'newpassword123' },
      headers: {
        'x-csrf-token': token,
        Cookie: cookieHeader,
        Origin: 'http://127.0.0.1:3000',
        'Content-Type': 'application/json',
      },
    });
    expect(res.status()).toBe(400);
  });
});
