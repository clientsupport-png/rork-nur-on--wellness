import { createClient } from '@supabase/supabase-js';

const [, , command, id] = process.argv;
const url = process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const stop = message => { console.error(message); process.exit(1); };
if (!url || !key) stop('Configure the Supabase URL and server-only service role key before running this command.');
const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

if (command === 'create') {
  const email = process.env.NURION_EDITOR_EMAIL?.trim();
  const password = process.env.NURION_EDITOR_PASSWORD;
  if (!email || !password || password.length < 12) stop('Set NURION_EDITOR_EMAIL and a unique NURION_EDITOR_PASSWORD of at least 12 characters.');
  const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) stop(`Could not create the Auth account (${error?.code ?? 'unexpected response'}). For an existing account, use allow with its Auth UUID.`);
  const result = await supabase.from('cms_admins').insert({ id: data.user.id });
  if (result.error) {
    const cleanup = await supabase.auth.admin.deleteUser(data.user.id);
    stop(`Could not add administrator access (${result.error.code}). ${cleanup.error ? `The created Auth account still exists: ${data.user.id}.` : 'The unused Auth account was removed.'}`);
  }
  console.log(`Administrator provisioned: ${data.user.id}`);
} else if ((command === 'allow' || command === 'revoke') && uuid.test(id ?? '')) {
  if (command === 'allow') {
    const user = await supabase.auth.admin.getUserById(id);
    if (user.error || !user.data.user.email_confirmed_at || user.data.user.is_anonymous) stop('Use the UUID of a confirmed, non-anonymous Auth user.');
  }
  const result = command === 'allow' ? await supabase.from('cms_admins').upsert({ id }, { onConflict: 'id', ignoreDuplicates: true }) : await supabase.from('cms_admins').delete().eq('id', id);
  if (result.error) stop(`Could not update administrator access (${result.error.code}).`);
  console.log(command === 'allow' ? 'Administrator access granted.' : 'Administrator access revoked.');
} else stop('Usage: bun nurion/scripts/cms-admin.mjs create | allow AUTH_UUID | revoke AUTH_UUID');
