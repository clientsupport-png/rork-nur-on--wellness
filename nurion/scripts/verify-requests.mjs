// Checks the public request form's delivery against the live database, the way a visitor's browser
// reaches it: a request can be added, nothing can be read back, and protected columns stay protected.
// It removes the row it adds. Run from the project root:
//   rork env run -- bun nurion/scripts/verify-requests.mjs
// It prints outcomes only, never a key.

const url = (process.env.VITE_SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
const anon = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
const service = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!url || !anon || !service) {
  console.error('Missing the Supabase address or keys in the environment.');
  process.exit(1);
}

const table = `${url}/rest/v1/consultation_requests`;
const marker = 'Website delivery check';
const visitor = { apikey: anon, 'Content-Type': 'application/json', Prefer: 'return=minimal' };
const row = {
  kind: 'consultation',
  interest: 'unsure',
  name: marker,
  phone: '+91 00000 00000',
  email: null,
  time_preference: 'flexible',
  message: 'Automated check. Safe to delete.',
  whatsapp_updates: false,
  page: '/book',
};

const send = (body) => fetch(table, { method: 'POST', headers: visitor, body: JSON.stringify(body) });
const results = [];
const expect = (label, pass, detail) => {
  results.push(pass);
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${label}${detail ? ` (${detail})` : ''}`);
};

try {
  const added = await send(row);
  expect('a visitor can send a request', added.status === 201, `HTTP ${added.status}`);

  const read = await fetch(`${table}?select=id&limit=1`, { headers: { apikey: anon } });
  const rows = read.ok ? await read.json() : null;
  expect('a visitor cannot read requests', !read.ok || (Array.isArray(rows) && rows.length === 0), `HTTP ${read.status}`);

  const forged = await send({ ...row, status: 'handled' });
  expect('a visitor cannot set the status', !forged.ok, `HTTP ${forged.status}`);

  const short = await send({ ...row, name: 'A' });
  expect('an incomplete name is refused', !short.ok, `HTTP ${short.status}`);

  const noPhone = await send({ ...row, phone: 'call me' });
  expect('an unusable phone number is refused', !noPhone.ok, `HTTP ${noPhone.status}`);
} finally {
  const removed = await fetch(`${table}?name=eq.${encodeURIComponent(marker)}`, {
    method: 'DELETE',
    headers: { apikey: service, Authorization: `Bearer ${service}`, Prefer: 'return=representation' },
  });
  const gone = removed.ok ? await removed.json() : [];
  expect('the check row was removed', removed.ok && gone.length >= 1, `HTTP ${removed.status}, ${gone.length} row(s)`);
}

process.exit(results.every(Boolean) ? 0 : 1);
