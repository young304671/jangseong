// LOCAL ONLY: read the existing public closures once; all subsequent edits are in memory.
// Does not import any Google saver, send mail, execute SQL, or write to Supabase.
import http from 'node:http';
import { createServer, loadEnv } from 'vite';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createHandler } from '../server/booking.js';
import { loadClosures, createClosuresHandler } from '../server/closures.js';
import { validateClosure } from '../closures-shared.js';
import holidays from '../api/holidays.js';
const port = Number(process.argv[2] || process.env.CLOSURES_PREVIEW_PORT || 4174);
const base = `http://127.0.0.1:${port}`;
const env = loadEnv('development', process.cwd(), '');
let rows;
try { rows = await loadClosures(env); }
catch { console.error('Could not read the existing public closure data. No preview started; no database changes made.'); process.exit(1); }
let mockBookings = 0;
const booking = createHandler({
  env: { BOOKING_APPS_SCRIPT_URL: 'local-only', BOOKING_WEBHOOK_SECRET: 'local-only', BOOKING_ALLOWED_ORIGINS: base },
  readClosures: async () => rows,
  save: async () => { mockBookings++; },
});
const closures = createClosuresHandler({ read: async () => rows.filter(row => row.enabled) });
const guard = `<script>
// Local preview only: disallow external mutations even on the real login/admin page.
const previewFetch = window.fetch.bind(window);
window.fetch = (input, options = {}) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, location.href);
  const method = String(options.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
  if (url.hostname.endsWith('.supabase.co') && !['GET', 'HEAD'].includes(method)) {
    return Promise.resolve(new Response(JSON.stringify({ message: '이 미리보기에서는 실제 DB 변경과 로그인을 실행하지 않습니다. /preview/admin/에서 휴무일 화면을 확인해 주세요.' }), { status: 403, headers: { 'Content-Type': 'application/json' } }));
  }
  return previewFetch(input, options);
};
</script>`;
const vite = await createServer({
  server: { middlewareMode: true, hmr: { port: port + 20504 } }, appType: 'mpa',
  plugins: [{ name: 'local-preview-write-guard', transformIndexHtml: { order: 'pre', handler: html => html.replace('<head>', '<head>' + guard) } }],
});
async function body(req) { let raw = ''; for await (const chunk of req) { raw += chunk; if (raw.length > 20000) throw new Error(); } return raw ? JSON.parse(raw) : {}; }
const server = http.createServer(async (req, res) => {
  res.status = code => { res.statusCode = code; return res; };
  res.json = data => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(data)); };
  const url = new URL(req.url, base);
  try {
    if (url.pathname === '/api/booking') { req.body = req.method === 'POST' ? await body(req) : undefined; return await booking(req, res); }
    if (url.pathname === '/api/closures') return await closures(req, res);
    if (url.pathname === '/api/holidays') return await holidays(req, res);
    if (url.pathname === '/__preview/state') return res.json({ localOnly: true, mockBookings, closures: rows });
    if (url.pathname === '/__preview/closures') {
      res.setHeader('Cache-Control', 'no-store');
      if (req.method === 'GET') return res.json([...rows].sort((a, b) => b.start_date.localeCompare(a.start_date)));
      // Only local browser requests can edit the ephemeral copy.
      if (req.headers.origin !== base) return res.status(403).json({ message: 'Local preview only' });
      const value = await body(req);
      if (req.method === 'POST') {
        const row = { ...validateClosure(value), id: randomUUID(), created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
        rows.push(row); return res.json([{ id: row.id }]);
      }
      const id = url.searchParams.get('id');
      const row = rows.find(item => item.id === id);
      if (!row) return res.status(404).json({ message: 'Not found' });
      if (req.method === 'PATCH') { Object.assign(row, validateClosure(value), { updated_at: new Date().toISOString() }); return res.json([{ id }]); }
      if (req.method === 'DELETE') { rows = rows.filter(item => item.id !== id); return res.json([{ id }]); }
      return res.status(405).json({ message: 'Unsupported method' });
    }
    if (url.pathname === '/preview/admin/' || url.pathname === '/preview/admin') {
      const html = await readFile(new URL('./closures-admin-preview.html', import.meta.url), 'utf8');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.end(await vite.transformIndexHtml(url.pathname, html));
    }
    vite.middlewares(req, res);
  } catch { res.status(400).json({ message: '로컬 미리보기 요청을 처리하지 못했습니다.' }); }
});
server.listen(port, '127.0.0.1', () => console.log(`Safe local preview: ${base}\nAdmin demo: ${base}/preview/admin/\nDatabase reads only; edits and bookings stay in server memory.`));
