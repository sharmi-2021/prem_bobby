import {client, PUBLIC_POST, STATIC_POSTS, SITE_URL} from '../lib/sanity.js'
import {truncateAtWord} from '../lib/seo.js'

const xmlEsc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** RSS 2.0 feed of public, indexable posts (Sanity + static), newest first. */
export default async function handler(req, res) {
  let cms = []
  try {
    cms = await client.fetch(`*[${PUBLIC_POST} && noIndex != true && !defined(canonicalUrl)]
      | order(coalesce(publishedAt, _createdAt) desc)[0...50]{
        title, "slug": slug.current, "date": coalesce(publishedAt, _createdAt),
        "excerpt": coalesce(metaDescription, pt::text(body[_type == "block"][0...2])),
        "category": categories[0]->title
      }`)
  } catch (err) {
    console.error('Sanity fetch failed', err)
  }
  const cmsSlugs = new Set(cms.map((p) => p.slug))
  const items = [...cms, ...STATIC_POSTS.filter((p) => !cmsSlugs.has(p.slug))].sort(
    (a, b) => new Date(b.date) - new Date(a.date),
  )

  const feedUrl = `${SITE_URL}/blog/feed.xml`
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>AllBrand Repair Blog — Washing Machine Repair Tips, Chennai</title>
    <link>${SITE_URL}/blog/</link>
    <description>Washing machine repair, maintenance and troubleshooting guides from Chennai's certified technicians.</description>
    <language>en-IN</language>
    <atom:link href="${feedUrl}" rel="self" type="application/rss+xml" />
    ${items[0] ? `<lastBuildDate>${new Date(items[0].date).toUTCString()}</lastBuildDate>` : ''}
${items
  .map((p) => {
    const url = `${SITE_URL}/blog/${p.slug}/`
    return `    <item>
      <title>${xmlEsc(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(p.date).toUTCString()}</pubDate>
      ${p.category ? `<category>${xmlEsc(p.category)}</category>` : ''}
      <description>${xmlEsc(truncateAtWord(p.excerpt || '', 300))}</description>
    </item>`
  })
  .join('\n')}
  </channel>
</rss>
`
  res.statusCode = 200
  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8')
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600')
  res.end(xml)
}
