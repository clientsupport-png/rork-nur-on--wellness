// Explicit setup verification for a NEW, empty Supabase project. Not run by the web test suite.
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publicKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const serverKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
assert(process.argv.includes('--empty-setup') && url && publicKey && serverKey, 'Requires --empty-setup and server-side Supabase credentials.');
const connect = key => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const service = connect(serverKey);
const admin = connect(publicKey);
const other = connect(publicKey);
const anon = connect(publicKey);
const ok = (response, label) => { assert(!response.error, `${label}: ${response.error?.message ?? ''}`); return response.data; };
const bucket = 'cms-media';
const key = `cms-setup-${crypto.randomUUID()}`;
const credentials = () => ({ email: `cms-${crypto.randomUUID()}@example.com`, password: `${crypto.randomUUID()}!` });
const users = [];
const paths = [];
const ids = [];
let passed = 0;
const proof = name => { passed++; console.log(`✓ ${name}`); };
assert.equal(ok(await service.from('cms_documents').select('id').limit(1), 'setup check').length, 0, 'Refusing to run: database contains editorial content.');
assert.equal(ok(await service.from('cms_media').select('id').limit(1), 'media setup check').length, 0, 'Refusing to run: database contains media.');

try {
  assert((await anon.auth.signUp(credentials())).error, 'Public signup must be disabled.');
  for (const actor of [admin, other]) {
    const login = credentials();
    const { user } = ok(await service.auth.admin.createUser({ ...login, email_confirm: true }), 'create disposable account');
    users.push(user.id);
    if (actor === admin) ok(await service.from('cms_admins').insert({ id: user.id }), 'allowlist disposable editor');
    ok(await actor.auth.signInWithPassword(login), 'password sign-in');
  }
  assert.equal(ok(await admin.rpc('cms_is_admin'), 'check editor role'), true);
  assert.equal(ok(await other.rpc('cms_is_admin'), 'check other role'), false);
  assert((await anon.rpc('cms_is_admin')).error);
  proof('Public signup disabled; native sign-in and administrator allowlist verified');

  const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
  async function upload() {
    const path = `images/${crypto.randomUUID()}.gif`;
    paths.push(path);
    ok(await admin.storage.from(bucket).upload(path, pixel, { contentType: 'image/gif', upsert: false }), 'upload image');
    const row = ok(await admin.from('cms_media').insert({ name: key, path, url: `cms-media:${path}`, mime_type: 'image/gif', byte_size: pixel.length }).select().single(), 'register image');
    ids.push(row.id);
    return row;
  }
  const initial = await upload();
  const replacement = await upload();
  const external = ok(await admin.from('cms_media').insert({ name: key, url: `https://example.com/${key}.mp4`, mime_type: 'video/external' }).select().single(), 'register hosted video');
  ids.push(external.id);
  assert((await other.storage.from(bucket).upload(`images/${crypto.randomUUID()}.gif`, pixel, { contentType: 'image/gif' })).error);
  assert((await other.rpc('cms_save', { p_key: key, p_content: {}, p_publish: true, p_expected: null })).error);
  proof('Admin can upload and register media; other accounts cannot upload or publish');

  const readLive = async () => ok(await anon.from('cms_published').select('content').eq('key', key), 'read public snapshot');
  const save = async (content, publish, stamp) => ok(await admin.rpc('cms_save', { p_key: key, p_content: content, p_publish: publish, p_expected: stamp }), 'save/publish');
  const signAnon = async path => {
    const response = await fetch(`${url}/storage/v1/object/sign/${bucket}`, { method: 'POST', headers: { apikey: publicKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ paths: [path], expiresIn: 60 }) });
    if (!response.ok) return null;
    const [row] = await response.json();
    return row?.signedURL ? new URL(`/storage/v1${row.signedURL}`, url).href : null;
  };
  const draft = { title: 'Disposable draft', nested: [{ url: initial.url }] };
  let timestamp = await save(draft, false, null);
  assert((await anon.from('cms_documents').select('draft').eq('key', key)).error);
  assert.equal(ok(await other.from('cms_documents').select('draft').eq('key', key), 'non-admin draft filter').length, 0);
  assert.equal((await readLive()).length, 0);
  assert.equal(await signAnon(initial.path), null);
  assert((await other.storage.from(bucket).createSignedUrl(initial.path, 60)).error);
  assert(ok(await admin.storage.from(bucket).createSignedUrl(initial.path, 60), 'draft asset signing').signedUrl);
  proof('Draft copy and images are private; editor can sign preview images');

  timestamp = await save(draft, true, timestamp);
  assert.deepEqual((await readLive())[0].content, draft);
  const signed = await signAnon(initial.path);
  assert(signed, 'Published image should sign for an anonymous visitor.');
  assert((await fetch(signed)).ok, 'Anonymous visitor should be able to load the signed object.');
  const next = { title: 'Replacement draft', nested: [{ url: replacement.url }] };
  timestamp = await save(next, false, timestamp);
  assert.deepEqual((await readLive())[0].content, draft);
  assert.equal(await signAnon(replacement.path), null);
  for (const media of [initial, replacement]) assert((await admin.rpc('cms_delete_media', { p_id: media.id, p_finish: false })).error);
  assert((await admin.rpc('cms_save', { p_key: key, p_content: draft, p_publish: true, p_expected: null })).error);
  proof('Published assets load anonymously; draft replacement and stale edits cannot change live content');

  ok(await admin.rpc('cms_discard', { p_key: key, p_expected: timestamp }), 'discard unpublished edit');
  const row = ok(await admin.from('cms_documents').select('draft,updated_at').eq('key', key).single(), 'restored draft');
  assert.deepEqual(row.draft, draft);
  timestamp = await save(next, true, row.updated_at);
  assert.deepEqual((await readLive())[0].content, next);
  assert(await signAnon(replacement.path));
  assert.equal(await signAnon(initial.path), null);
  ok(await admin.rpc('cms_delete_media', { p_id: initial.id, p_finish: false }), 'reserve unused file deletion');
  ok(await admin.storage.from(bucket).remove([initial.path]), 'remove unused file');
  ok(await admin.rpc('cms_delete_media', { p_id: initial.id, p_finish: true }), 'finalize unused file deletion');
  proof('Discard restores live version; republish switches image; only unreferenced files delete');
} finally {
  const cleanup = [];
  cleanup.push(await service.from('cms_published').delete().eq('key', key));
  cleanup.push(await service.from('cms_documents').delete().eq('key', key));
  if (paths.length) cleanup.push(await service.storage.from(bucket).remove(paths));
  if (ids.length) cleanup.push(await service.from('cms_media').delete().in('id', ids));
  cleanup.push(await service.from('cms_activity').delete().eq('subject', key));
  for (const id of users.reverse()) cleanup.push(await service.auth.admin.deleteUser(id));
  assert.deepEqual(cleanup.flatMap(item => item.error ? [item.error.message] : []), [], 'The disposable records must be cleaned up.');
  console.log('Disposable records and accounts removed.');
}
console.log(`${passed} hosted-backend checks passed.`);
