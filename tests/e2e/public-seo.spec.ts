import { test, expect } from '@playwright/test';

/**
 * public-seo.spec.ts
 * Tests: HTTP status, title, meta description, h1 count, SEO files,
 *        security headers, horizontal overflow on desktop & mobile.
 */

const PUBLIC_ROUTES = ['/', '/login', '/signup', '/privacy', '/terms'];

test.describe('Public pages — HTTP & SEO', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route} returns 200 and has <title>`, async ({ page }) => {
      const response = await page.goto(route);
      expect(response?.status(), `${route} HTTP status`).toBe(200);
      const title = await page.title();
      expect(title.length, `${route} title should not be empty`).toBeGreaterThan(0);
    });

    test(`${route} has exactly one <h1>`, async ({ page }) => {
      await page.goto(route);
      const h1Count = await page.locator('h1').count();
      expect(h1Count, `${route} should have exactly 1 <h1>`).toBe(1);
    });

    test(`${route} has meta description`, async ({ page }) => {
      await page.goto(route);
      const desc = await page
        .locator('meta[name="description"]')
        .getAttribute('content');
      expect(desc, `${route} meta description`).toBeTruthy();
    });

    test(`${route} no horizontal overflow (desktop)`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `${route} should not have horizontal overflow on desktop`).toBe(false);
    });

    test(`${route} no horizontal overflow (mobile 375px)`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `${route} should not have horizontal overflow on mobile`).toBe(false);
    });
  }

  test('robots.txt returns 200 and disallows private paths', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.status()).toBe(200);
    const text = await res.text();
    expect(text).toContain('User-Agent: *');
    expect(text).toContain('Disallow: /api/');
  });

  test('sitemap.xml returns 200 with URLs', async ({ request }) => {
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);
    const xml = await res.text();
    expect(xml).toContain('<urlset');
    expect(xml).toContain('/login');
    expect(xml).toContain('/signup');
  });

  test('homepage has OpenGraph, Twitter, viewport, and skip link', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:description"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveCount(1);
    await expect(page.locator('meta[name="viewport"]')).toHaveCount(1);
    await expect(page.locator('a[href="#main-content"]')).toHaveCount(1);
    await expect(page.locator('#main-content')).toHaveCount(1);
  });
});

test.describe('Security headers', () => {
  test('homepage has required security headers', async ({ request }) => {
    const res = await request.get('/');
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    expect(res.headers()['x-frame-options']).toBe('DENY');
    expect(res.headers()['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(res.headers()['content-security-policy']).toContain("default-src 'self'");
    expect(res.headers()['strict-transport-security']).toContain('max-age=');
    expect(res.headers()['cross-origin-opener-policy']).toBe('same-origin');
    // X-Powered-By should NOT be present
    expect(res.headers()['x-powered-by']).toBeFalsy();
  });
});
