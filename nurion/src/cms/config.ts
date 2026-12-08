const env = import.meta.env;
export const cmsUrl = (env.VITE_SUPABASE_URL || env.EXPO_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
export const cmsKey = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
export const cmsReady = Boolean(cmsUrl && cmsKey);
export const mediaBucket = 'cms-media';
