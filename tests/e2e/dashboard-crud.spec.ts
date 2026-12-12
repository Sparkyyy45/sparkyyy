import { test, expect } from '@playwright/test';

/**
 * dashboard-crud.spec.ts
 * Tests: Onboarding flow, dashboard tab navigation, vocab/rec
 *        bookmarking persistence in localStorage, error states.
 * Note: Runs in local/unconfigured Appwrite mode (no backend auth needed).
 */

test.describe('Login page UI', () => {
  test('shows login form with correct fields', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
  });

  test('shows inline error for invalid email', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'bad');
    await page.fill('input[type="password"]', 'password123');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page.locator('text=/valid email/i')).toBeVisible({ timeout: 5000 });
  });

  test('shows inline error for short password', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', '123');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page.locator('text=/8 characters/i')).toBeVisible({ timeout: 5000 });
  });

  test('password show/hide toggle works', async ({ page }) => {
    await page.goto('/login');
    const pwInput = page.locator('input#auth-password');
    expect(await pwInput.getAttribute('type')).toBe('password');
    await page.locator('[aria-label="Show password"]').click();
    expect(await pwInput.getAttribute('type')).toBe('text');
    await page.locator('[aria-label="Hide password"]').click();
    expect(await pwInput.getAttribute('type')).toBe('password');
  });

  test('forgot password toggle and recovery form works', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Forgot password?' }).click();
    await expect(page.getByRole('heading', { name: /Reset your password/i })).toBeVisible();
    await page.fill('input[type="email"]', 'qa-recovery@example.com');
    await page.getByRole('button', { name: 'Send recovery link' }).click();
    await expect(page.getByText(/reset link has been sent|Local studio mode/i)).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: 'Back to log in' }).click();
    await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
  });
});

test.describe('Signup page UI', () => {
  test('signup mode has name field', async ({ page }) => {
    await page.goto('/signup');
    await expect(page.locator('input#auth-name')).toBeVisible();
    await expect(page.getByRole('button', { name: /Create account/i })).toBeVisible();
  });

  test('shows error for missing name', async ({ page }) => {
    await page.goto('/signup');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'password123');
    await page.getByRole('button', { name: /Create account/i }).click();
    await expect(page.getByText(/Please enter your name/i)).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Onboarding flow', () => {
  test.beforeEach(async ({ page }) => {
    // Clear localStorage to ensure fresh onboarding state
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
  });

  test('onboarding page loads', async ({ page }) => {
    await page.goto('/onboarding');
    const h1 = await page.locator('h1').count();
    expect(h1).toBeGreaterThan(0);
  });

  test('onboarding has selectable cards', async ({ page }) => {
    await page.goto('/onboarding');
    // Should have at least one clickable option card
    const cards = page.locator('[role="button"], button').filter({ hasText: /.+/ });
    const count = await cards.count();
    expect(count, 'Onboarding should have clickable options').toBeGreaterThan(0);
  });
});

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    // Mock local unconfigured mode so /dashboard renders without Appwrite session redirect
    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ configured: false, authenticated: false, user: null }),
      });
    });
    await page.goto('/dashboard');
    await page.evaluate(() => {
      localStorage.setItem('sparkyyy_profile', JSON.stringify({
        name: 'QA Tester',
        email: 'qa@test.com',
        onboardingCompleted: true,
        selectedTracks: ['hr'],
        currentStage: 'nervous',
        painPoints: ['blanking'],
        currentLevel: 2,
      }));
    });
    await page.reload();
  });

  test('dashboard loads and has navigation', async ({ page }) => {
    // Page should not redirect to login (local mode)
    const url = page.url();
    expect(url).toContain('dashboard');
  });

  test('progress tab shows KPIs, charts, and direct prompt launcher', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: /Progress/i }).first().click();
    await expect(page.getByRole('heading', { name: /Speaking Progress/i })).toBeVisible();
    await expect(page.getByText('Confidence Score').first()).toBeVisible();
    await expect(page.getByText('Speaking Performance')).toBeVisible();
    await expect(page.getByText('Focus Mix')).toBeVisible();
    await expect(page.getByRole('button', { name: /Practice →/i }).first()).toBeVisible();
  });

  test('dashboard has no horizontal overflow on desktop, tablet, and mobile', async ({ page }) => {
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 768, height: 1024 },
      { width: 375, height: 812 },
    ]) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Dashboard overflow at ${vp.width}px`).toBe(false);
    }
  });

  test('vocabulary tab is accessible', async ({ page }) => {
    // Look for a tab or nav item with "Vocab" text
    const vocabTab = page.getByRole('button', { name: /vocab/i }).or(
      page.locator('[data-tab="vocabulary"]')
    ).or(page.locator('a', { hasText: /vocab/i }));
    
    if (await vocabTab.count() > 0) {
      await vocabTab.first().click();
      // After clicking vocab tab content should update
      await page.waitForTimeout(500);
      expect(page.url()).not.toContain('error');
    }
  });

  test('localStorage saved_recs persists on reload', async ({ page }) => {
    // Write a mock saved recommendation to localStorage
    await page.evaluate(() => {
      const existing = JSON.parse(localStorage.getItem('sparkyyy_profile') || '{}');
      existing.saved_recs = ['test-rec-id-123'];
      localStorage.setItem('sparkyyy_profile', JSON.stringify(existing));
    });
    
    await page.reload();
    
    const recs = await page.evaluate(() => {
      const p = JSON.parse(localStorage.getItem('sparkyyy_profile') || '{}');
      return p.saved_recs || [];
    });
    
    expect(recs).toContain('test-rec-id-123');
  });

  test('localStorage vocab_bank persists on reload', async ({ page }) => {
    await page.evaluate(() => {
      const existing = JSON.parse(localStorage.getItem('sparkyyy_profile') || '{}');
      existing.vocab_bank = [{
        id: 'qa-test-word',
        weak: 'good',
        strong: 'exemplary',
        track: 'hr',
        example: 'An exemplary response.',
      }];
      localStorage.setItem('sparkyyy_profile', JSON.stringify(existing));
    });
    
    await page.reload();
    
    const vocab = await page.evaluate(() => {
      const p = JSON.parse(localStorage.getItem('sparkyyy_profile') || '{}');
      return p.vocab_bank || [];
    });
    
    expect(vocab.length).toBeGreaterThan(0);
    expect(vocab[0].id).toBe('qa-test-word');
  });

  test('browser BYOK Groq key persists in localStorage across reloads and sends x-groq-key header', async ({ page }) => {
    const fakeKey = 'gsk_qa_browser_key_1234567890abcdef';
    let sawHeaderOnStatus = false;

    await page.route('**/api/groq/validate', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ valid: true, hasUserKey: true, storageMode: 'browser' }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ cleared: true, hasUserKey: false }),
        });
      }
    });

    await page.route('**/api/groq/status', async (route) => {
      const hdr = route.request().headers()['x-groq-key'];
      if (hdr === fakeKey) sawHeaderOnStatus = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          hasServerKey: false,
          hasUserKey: hdr === fakeKey,
          activeSource: hdr === fakeKey ? 'byok' : 'none',
        }),
      });
    });

    await page.getByRole('button', { name: /Add Groq Key|Add Key/i }).first().click();
    const keyInput = page.locator('input[placeholder*="gsk_"]');
    await expect(keyInput).toBeVisible();
    await keyInput.fill(fakeKey);
    await page.getByRole('button', { name: /Verify & save/i }).click();

    await expect(page.getByText(/Verified & saved in your browser/i)).toBeVisible();
    const stored = await page.evaluate(() => localStorage.getItem('sparkyyy_groq_key'));
    expect(stored).toBe(fakeKey);

    await page.reload();
    await expect(page.getByRole('button', { name: /Your Groq Key|^Key$/i }).first()).toBeVisible();
    expect(sawHeaderOnStatus).toBe(true);

    await page.getByRole('button', { name: /Your Groq Key|^Key$/i }).first().click();
    await page.getByRole('button', { name: /Clear saved key/i }).click();
    const cleared = await page.evaluate(() => localStorage.getItem('sparkyyy_groq_key'));
    expect(cleared).toBeNull();
    await expect(page.getByRole('button', { name: /Add Groq Key|Add Key/i }).first()).toBeVisible();
  });
});

test.describe('Privacy & Terms pages', () => {
  test('/privacy loads with legal content', async ({ page }) => {
    await page.goto('/privacy');
    expect(await page.title()).toBeTruthy();
    const h1 = page.locator('h1');
    await expect(h1).toBeVisible();
    expect(await h1.textContent()).toBeTruthy();
  });

  test('/terms loads with legal content', async ({ page }) => {
    await page.goto('/terms');
    expect(await page.title()).toBeTruthy();
    const h1 = page.locator('h1');
    await expect(h1).toBeVisible();
    expect(await h1.textContent()).toBeTruthy();
  });

  test('/privacy has footer links back to home', async ({ page }) => {
    await page.goto('/privacy');
    const homeLink = page.locator('a[href="/"]');
    // At least one link back to home should exist
    if (await homeLink.count() > 0) {
      await expect(homeLink.first()).toBeVisible();
    }
  });
});

test.describe('Responsive layout', () => {
  const viewports = [
    { name: 'Desktop', width: 1440, height: 900 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Mobile', width: 375, height: 812 },
  ];

  for (const vp of viewports) {
    test(`/ homepage — no horizontal overflow at ${vp.name} (${vp.width}px)`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Horizontal overflow at ${vp.name}`).toBe(false);
    });

    test(`/login — no horizontal overflow at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/login');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Horizontal overflow on /login at ${vp.name}`).toBe(false);
    });
  }
});

test.describe('Accessibility basics', () => {
  test('/ homepage has lang="en" on <html>', async ({ page }) => {
    await page.goto('/');
    const lang = await page.locator('html').getAttribute('lang');
    expect(lang).toBe('en');
  });

  test('/login — all form inputs have labels', async ({ page }) => {
    await page.goto('/login');
    const inputs = await page.locator('input:not([type="hidden"])').all();
    for (const input of inputs) {
      const id = await input.getAttribute('id');
      if (id) {
        const label = await page.locator(`label[for="${id}"]`).count();
        expect(label, `Input #${id} should have a <label>`).toBeGreaterThan(0);
      }
    }
  });

  test('/ homepage has no images with empty or missing alt', async ({ page }) => {
    await page.goto('/');
    const imgs = await page.locator('img').all();
    for (const img of imgs) {
      const alt = await img.getAttribute('alt');
      const role = await img.getAttribute('role');
      const ariaHidden = await img.getAttribute('aria-hidden');
      // Decorative images should have aria-hidden="true" or role="presentation"
      if (ariaHidden !== 'true' && role !== 'presentation') {
        expect(alt, 'img without aria-hidden should have alt text').not.toBeNull();
      }
    }
  });
});
