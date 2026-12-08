import { readFileSync } from 'node:fs';
import { expect, test, type BrowserContext, type Page } from 'playwright/test';

const cms = 'https://cms.test';
const media = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
const clip = readFileSync(new URL('./test-clip.webm', import.meta.url));
const date = '2026-11-18T09:00:00.000Z';
const stamp = (seconds: number) => new Date(Date.parse(date) + seconds * 1000).toISOString();
const base64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const id = 'd6d7fb19-e287-474c-bfd8-ee4acf354d29';
const token = `${base64({ alg: 'HS256', typ: 'JWT' })}.${base64({ sub: id, role: 'authenticated', exp: 2_000_000_000 })}.c2ln`;

async function fixture(context: BrowserContext) {
  let allowed = true;
  let revision = 0;
  const drafts = new Map<string, { key: string; draft: Record<string, unknown>; updated_at: string }>();
  const live = new Map<string, { key: string; content: Record<string, unknown>; published_at: string }>();
  const files: { id: string; name: string; url: string; path: string | null; mime_type: string; byte_size: number | null; deleting: boolean; created_at: string }[] = [];
  async function attach(target: BrowserContext) {
  await target.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind: string, ...args: unknown[]) {
      if (kind.startsWith('webgl')) return null;
      return Reflect.apply(original, this, [kind, ...args]);
    } as typeof original;
  });
  await target.route('https://example.com/walkthrough.webm', route => route.fulfill({ contentType: 'video/webm', body: clip }));
  await target.route(`${cms}/**`, async route => {
    const req = route.request();
    const { pathname } = new URL(req.url());
    const response = (json: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, json });
    const auth = req.headers().authorization === `Bearer ${token}`;
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS' } });
    if (pathname === '/auth/v1/token') {
      const login = req.postDataJSON();
      if (login.password !== 'test-only-password') return response({ code: 'invalid_credentials', msg: 'Invalid login credentials' }, 400);
      allowed = login.email === 'editor@example.com';
      return response({ access_token: token, token_type: 'bearer', expires_in: 3600, expires_at: 2_000_000_000, refresh_token: 'mock-refresh', user: { id, email: login.email, app_metadata: {}, user_metadata: {}, aud: 'authenticated', created_at: date } });
    }
    if (pathname === '/auth/v1/logout') return route.fulfill({ status: 204 });
    if (pathname.endsWith('/cms_is_admin')) return response(auth && allowed);
    if (pathname.endsWith('/cms_published')) return response([...live.values()]);
    if (pathname.includes('/object/sign/cms-media/') && req.method() === 'GET') return pathname.endsWith('.webm')
      ? route.fulfill({ contentType: 'video/webm', body: clip }) : route.fulfill({ contentType: 'image/gif', body: media });
    if (pathname.endsWith('/object/sign/cms-media')) {
      const paths: string[] = req.postDataJSON().paths;
      const published = JSON.stringify([...live.values()]);
      return response(paths.map(p => auth && allowed || published.includes(JSON.stringify(`cms-media:${p}`))
        ? { path: p, signedURL: `/object/sign/cms-media/${p}?token=mock` } : { path: p, error: 'Not permitted' }));
    }
    if (!auth || !allowed) return response({ message: 'Not permitted' }, 403);
    if (pathname.endsWith('/cms_documents')) return response([...drafts.values()]);
    if (pathname.endsWith('/cms_activity')) return response([]);
    if (pathname.endsWith('/cms_save')) {
      const { p_key, p_content, p_publish, p_expected } = req.postDataJSON();
      if ((drafts.get(p_key)?.updated_at ?? null) !== p_expected) return response({ message: 'Stale revision' }, 409);
      const updated_at = stamp(++revision);
      drafts.set(p_key, { key: p_key, draft: p_content, updated_at });
      if (p_publish) live.set(p_key, { key: p_key, content: p_content, published_at: updated_at });
      return response(updated_at);
    }
    if (pathname.endsWith('/cms_discard')) {
      const { p_key } = req.postDataJSON();
      if (live.has(p_key)) drafts.set(p_key, { key: p_key, draft: live.get(p_key)!.content, updated_at: stamp(++revision) });
      else drafts.delete(p_key);
      return response(null);
    }
    if (pathname.endsWith('/cms_media')) {
      if (req.method() === 'GET') return response(files);
      const body = req.postDataJSON();
      const row = { path: null, byte_size: null, ...body, id: `media-${files.length + 1}`, created_at: date, deleting: false };
      files.unshift(row);
      return response(row, 201);
    }
    if (pathname.startsWith('/storage/v1/object/cms-media/') && req.method() === 'POST') return response({ Key: pathname.replace('/storage/v1/object/', '') }, 200);
    return response({ message: `Unexpected test endpoint: ${pathname}` }, 404);
  });
  }
  await attach(context);
  return { live, drafts, files, attach };
}
async function login(page: Page, email = 'editor@example.com', password = 'test-only-password') {
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}
async function ready(page: Page) { await expect(page.locator('html')).toHaveAttribute('data-phase', 'ready', { timeout: 12000 }); }
async function publish(page: Page) {
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await page.getByRole('button', { name: 'Publish now' }).click();
  await expect(page.getByRole('complementary', { name: 'Publication controls' }).getByRole('status')).toContainText('Published.');
}

test('login rejects invalid credentials and non-admin accounts; direct preview is private', async ({ page, context }) => {
  await fixture(context);
  await page.goto('/admin/preview');
  await expect(page.getByRole('heading', { name: 'Private preview' })).toBeVisible();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  await page.getByRole('link', { name: 'Go to studio' }).click();
  await login(page, 'editor@example.com', 'incorrect');
  await expect(page.getByRole('alert')).toContainText('Invalid login credentials');
  await login(page, 'reader@example.com');
  await expect(page.getByRole('heading', { name: 'Access is restricted' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Studio navigation' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page);
  await expect(page.getByRole('heading', { name: /A considered space/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('draft preview uses the real site; publishing, refresh and discard are separate', async ({ page, context, browser }) => {
  const data = await fixture(context);
  await page.goto('/admin/edit/hero');
  await login(page);
  await page.getByLabel('Line 1', { exact: true }).fill('A more considered ritual');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByRole('status')).toContainText('Draft saved');
  expect(data.live.has('hero')).toBe(false);
  const [preview] = await Promise.all([context.waitForEvent('page'), page.getByRole('button', { name: 'Preview', exact: true }).click()]);
  await ready(preview);
  await expect(preview.locator('#hero-title')).toContainText('A more considered ritual');
  await expect(preview.getByRole('note').filter({ hasText: 'Private preview' })).toBeVisible();
  const privateUrl = preview.url();
  await preview.close();
  const anonymous = await browser.newContext({ reducedMotion: 'reduce' });
  try {
    await data.attach(anonymous);
    const visitor = await anonymous.newPage();
    await visitor.goto(new URL('/', page.url()).href);
    await ready(visitor);
    await expect(visitor.locator('#hero-title')).toContainText('The Beauty of');
    await publish(page);
    await visitor.reload();
    await ready(visitor);
    await expect(visitor.locator('#hero-title')).toContainText('A more considered ritual');
    await visitor.goto(privateUrl);
    await expect(visitor.getByRole('heading', { name: 'Private preview' })).toBeVisible();
  } finally { await anonymous.close(); }
  await page.getByLabel('Line 1', { exact: true }).fill('Never publish this');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByRole('status')).toContainText('Draft saved');
  await page.getByRole('button', { name: 'Discard draft' }).click();
  await page.getByRole('button', { name: 'Discard changes' }).click();
  await expect(page.getByLabel('Line 1', { exact: true })).toHaveValue('A more considered ritual');
});

test('media upload, website image replacement, hosted video and repeated records', async ({ page, context }) => {
  const data = await fixture(context);
  await page.goto('/admin/edit/environment');
  await login(page);
  await page.getByText('Images', { exact: true }).click();
  const arrival = page.getByRole('group', { name: 'Arrival' });
  await arrival.getByLabel('Upload replacement for Arrival').setInputFiles({ name: 'studio.gif', mimeType: 'image/gif', buffer: media });
  await expect(arrival.getByLabel('Choose from library')).toHaveValue(/^cms-media:images\//);
  await arrival.getByLabel('Alternative text').fill('Two chairs in the lounge');
  await publish(page);
  expect(JSON.stringify(data.live.get('environment'))).toContain('Two chairs in the lounge');
  expect(JSON.stringify(data.live.get('environment'))).toContain(data.files[0].url);
  const site = await context.newPage();
  const signing = site.waitForResponse(res => res.url() === `${cms}/storage/v1/object/sign/cms-media` && res.request().method() === 'POST');
  await site.goto('/');
  const signed = await signing;
  expect(await signed.json()).toMatchObject([{ signedURL: expect.stringContaining('/object/sign/cms-media/images/') }]);
  await ready(site);
  const photo = site.locator('.env__pic--arrival img');
  await expect(photo).toHaveAttribute('alt', 'Concept image: Two chairs in the lounge');
  await expect(photo).toHaveAttribute('src', /cms\.test\/storage\/v1\/object\/sign\/cms-media\/images\//);
  await photo.scrollIntoViewIfNeeded();
  await expect.poll(() => photo.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBe(1);
  await site.close();
  await page.getByRole('link', { name: 'Media library' }).click();
  await page.getByLabel('Upload file', { exact: true }).setInputFiles({ name: 'test-clip.webm', mimeType: 'video/webm', buffer: clip });
  await page.getByRole('button', { name: 'Preview test-clip.webm' }).click();
  const video = page.getByRole('dialog').locator('video');
  await expect.poll(() => video.evaluate(el => (el as HTMLVideoElement).videoWidth)).toBe(32);
  await page.getByRole('button', { name: 'Close preview' }).click();
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copy URL for test-clip.webm' }).click();
  await expect(page.getByRole('status')).toContainText('Private studio link copied.');
  const privateMediaUrl = await page.evaluate(() => navigator.clipboard.readText());
  expect(privateMediaUrl).toMatch(/\/admin\/media\?asset=media-\d+$/);
  await page.goto(privateMediaUrl);
  await expect(page.getByRole('dialog', { name: 'test-clip.webm' })).toBeVisible();
  await page.getByRole('button', { name: 'Close preview' }).click();
  await page.getByRole('button', { name: 'Hosted video' }).click();
  await page.getByLabel('Display name').fill('Lounge walkthrough');
  await page.getByLabel('HTTPS video URL').fill('https://example.com/walkthrough.webm');
  await page.getByRole('button', { name: 'Add video' }).click();
  await expect(page.getByRole('heading', { name: 'Lounge walkthrough' })).toBeVisible();
  await page.getByRole('button', { name: 'Preview Lounge walkthrough' }).click();
  await expect(video).toHaveAttribute('src', 'https://example.com/walkthrough.webm');
  await expect.poll(() => video.evaluate(el => (el as HTMLVideoElement).videoWidth)).toBe(32);
  await page.getByRole('button', { name: 'Close preview' }).click();
  await expect(page.getByRole('button', { name: 'Delete studio.gif' })).toBeDisabled();
  await page.getByLabel('Filter media').selectOption('video');
  await expect(page.getByRole('heading', { name: 'studio.gif' })).toHaveCount(0);
  await page.goto('/admin/edit/navigation');
  await page.getByText('Our Philosophy', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Label', exact: true }).fill('Our approach');
  await page.getByRole('button', { name: 'Move Our approach up' }).click();
  await page.getByRole('button', { name: 'Remove Contact' }).click();
  await page.getByRole('button', { name: 'Add link' }).click();
  await page.getByText('Link 4', { exact: true }).click();
  await page.locator('details[open]').filter({ has: page.getByText('Link 4', { exact: true }) }).getByRole('textbox', { name: 'Label', exact: true }).fill('Find us');
  await publish(page);
  expect(data.live.get('navigation')?.content.links).toMatchObject([{ label: 'Our approach' }, { label: 'Explore' }, { label: 'Experiences' }, { label: 'Find us' }]);
  await page.goto('/admin/edit/footer');
  await page.getByLabel('Tagline').fill('Find your moment.');
  await publish(page);
  await page.goto('/admin/edit/menu');
  await page.getByText('Skin and face', { exact: true }).click();
  await page.getByRole('button', { name: 'Remove Face contouring', exact: true }).click();
  await page.getByRole('button', { name: 'Add service', exact: true }).click();
  await page.getByText('Service 8', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Name', exact: true }).last().fill('Editorial test service');
  await page.getByRole('button', { name: 'Move Editorial test service up' }).click();
  await publish(page);
  await page.goto('/');
  await ready(page);
  await expect(page.getByRole('contentinfo')).toContainText('Find your moment.');
  await expect(page.getByText('Editorial test service', { exact: true })).toBeVisible();
  await expect(page.getByText('Face contouring', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Footer' }).getByRole('link', { name: 'Find us' })).toHaveAttribute('href', '#contact');
});

test('public fallback, animated doors, booking and carousel still work', async ({ page, context }, testInfo) => {
  await fixture(context);
  await context.route(`${cms}/rest/v1/cms_published?*`, route => route.fulfill({ status: 503, body: 'Unavailable' }));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await ready(page);
  await expect(page.locator('html')).toHaveClass(/no-webgl/);
  if (testInfo.project.name === 'phone') {
    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible();
    await page.getByRole('link', { name: 'Explore', exact: true }).click();
  } else {
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Explore', exact: true }).click();
  }
  await expect(page).toHaveURL(/#explore$/);
  const door = page.locator('.door').first();
  await door.click();
  await expect(page.locator('.doors')).toHaveAttribute('data-state', 'open');
  const room = page.getByRole('dialog', { name: 'Move' });
  await expect(room).toBeVisible();
  await room.getByRole('button', { name: 'Book a Visit' }).click();
  await expect(page.getByRole('dialog', { name: 'Book a Visit' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(room).toBeVisible();
  await room.getByRole('button', { name: 'See the full menu' }).click();
  await expect(page).toHaveURL(/#experiences$/);
  if (testInfo.project.name === 'phone') {
    const second = page.getByRole('button', { name: 'B: Body contouring' });
    await second.click();
    await expect(second).toHaveAttribute('aria-current', 'true');
  } else {
    await page.getByRole('button', { name: 'Later divisions' }).click();
    await expect(page.getByRole('button', { name: 'Earlier divisions' })).toHaveAttribute('aria-disabled', 'false');
  }
  await expect(page.locator('.exp__bar')).toBeVisible();
  await page.goto('/missing-page');
  await expect(page.getByRole('heading', { name: "This page can't be found." })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Return home' })).toHaveAttribute('href', '/');
  expect(errors).toEqual([]);
});
