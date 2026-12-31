import { publicQuery, SITE_URL } from '../server/board.js';
import { postUrl, escapeHtml } from '../board-shared.js';
export default async function handler(req, res) {
  try {
    const posts = [];
    for (let offset = 0; ; offset += 1000) {
      const page = await publicQuery('posts', { select: 'category,slug,updated_at', order: 'id.asc' }, `${offset}-${offset + 999}`);
      posts.push(...page); if (page.length < 1000) break;
    }
    const paths = ['/blog/antifreeze-coolant-guide/', '/news/new-year-hours-2027/', '/car-care/snow-day-car-care/', '/blog/snow-day-car-care/', '/blog/engine-oil-level-dipstick/', '/blog/engine-oil-types-viscosity/', '/blog/ev-reducer/', '/car-care/instrument-cluster-replacement/', '/blog/instrument-cluster-replacement/', '/news/diesel-emissions-service/', '/blog/diesel-emissions/', '/repair-cases/avante-hybrid-12v-battery/', '/blog/hybrid-12v-battery/', '/car-care/hybrid-12v-battery/', '/blog/winter-car-check/', '/car-care/winter-car-check/', '/repair-cases/k5-lpg-fuel-filter/', '/blog/lpg-fuel-filter/', '/car-care/lpg-fuel-filter/', '/blog/wheel-alignment/', '/car-care/wheel-alignment/', '/', '/about/', '/services/', '/contact/', '/reviews-faq/', '/blog/', '/blog/summer-check/', '/blog/brake-pad-disc-replacement/', '/blog/winter-coolant/', '/blog/transmission-oil-exchange/', '/blog/aircon-check/', '/blog/engine-oil-basic-check/', '/blog/engine-oil-change-interval/', '/car-care/', '/car-care/transmission-oil-exchange/', '/repair-cases/', '/repair-cases/k5-coolant-exchange/', '/news/', '/faq/'];
    const items = paths.map(p => ({ url: SITE_URL + p })).concat(posts.map(p => ({ url: SITE_URL + postUrl(p), date: p.updated_at })));
    res.setHeader('Content-Type', 'application/xml; charset=utf-8'); res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60');
    res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items.map(p => `<url><loc>${escapeHtml(p.url)}</loc>${p.date ? `<lastmod>${escapeHtml(p.date)}</lastmod>` : ''}</url>`).join('')}</urlset>`);
  } catch { res.setHeader('Cache-Control', 'no-store'); res.status(503).send('Sitemap unavailable'); }
}
