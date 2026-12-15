import {getBlogSitemapEntries, renderUrlset} from '../lib/sitemap.js'

/** Sitemap for every blog post (Sanity + static), linked from robots.txt. */
export default async function handler(req, res) {
  try {
    const xml = renderUrlset(await getBlogSitemapEntries())
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/xml; charset=utf-8')
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600')
    res.end(xml)
  } catch (err) {
    console.error('Blog sitemap generation failed', err)
    res.statusCode = 503
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.end('Blog sitemap generation failed')
  }
}
