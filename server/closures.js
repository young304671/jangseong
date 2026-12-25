import { validateClosure } from '../closures-shared.js';

// Public key + RLS only. Never use or expose an administrator/service-role key.
export async function loadClosures(env = process.env, request = fetch) {
  if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_PUBLISHABLE_KEY) throw new Error('Closure database is not configured');
  const rows = [];
  for (let offset = 0; ; offset += 1000) {
    const url = new URL('/rest/v1/closures', env.VITE_SUPABASE_URL);
    url.search = new URLSearchParams({ select: 'id,start_date,end_date,message,enabled', enabled: 'eq.true', order: 'start_date.asc,id.asc', offset: String(offset), limit: '1000' });
    const response = await request(url, { headers: { apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY }, cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('Closure lookup failed');
    const page = await response.json();
    if (!Array.isArray(page)) throw new Error('Invalid closure response');
    for (const row of page) { validateClosure(row); rows.push(row); }
    if (page.length < 1000) return rows;
  }
}
export function createClosuresHandler({ read = loadClosures, env = process.env, now = () => new Date() } = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ message: '지원하지 않는 요청입니다.' }); }
    try { return res.status(200).json({ closures: await read(env), serverNow: now().toISOString() }); }
    catch { return res.status(503).json({ message: '휴무일 정보를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.' }); }
  };
}
