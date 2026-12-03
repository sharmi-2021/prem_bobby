import {client, PUBLIC_POST, STATIC_POSTS, SITE_URL} from '../lib/sanity.js'

const xmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Sitemap for every blog post (Sanity + static), linked from robots.txt. */
export default async function handler(req, res) {
  let cms = []
  try {
    cms = await client.fetch(
      // noindex posts must not be listed in a sitemap
      `*[${PUBLIC_POST} && noIndex != true]{"slug": slug.current, "lastmod": _updatedAt, canonicalUrl}`,
    )
  } catch (err) {
    console.error('Sanity fetch failed', err)
  }
  const cmsSlugs = new Set(cms.map((p) => p.slug))
  const urls = [
    {loc: `${SITE_URL}/blog/`, lastmod: new Date().toISOString(), freq: 'daily', priority: '0.8'},
    // Posts canonicalised to another URL don't belong in this sitemap
    ...cms.filter((p) => !p.canonicalUrl).map((p) => ({loc: `${SITE_URL}/blog/${p.slug}/`, lastmod: p.lastmod, freq: 'weekly', priority: '0.7'})),
    ...STATIC_POSTS.filter((p) => !cmsSlugs.has(p.slug)).map((p) => ({loc: `${SITE_URL}/blog/${p.slug}/`, lastmod: p.date, freq: 'monthly', priority: '0.7'})),
  ]
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${xmlEsc(u.loc)}</loc>
    <lastmod>${xmlEsc(String(u.lastmod).slice(0, 10))}</lastmod>
    <changefreq>${u.freq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`
  res.statusCode = 200
  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600')
  res.end(xml)
}
