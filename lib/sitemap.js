import {client, PUBLIC_POST, STATIC_POSTS, SITE_URL} from './sanity.js'

const xmlEsc = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const lastmodDate = (value) => {
  const timestamp = Date.parse(value)
  return Number.isNaN(timestamp) ? null : new Date(timestamp).toISOString().slice(0, 10)
}

export async function getBlogSitemapEntries() {
  const cmsPosts = await client.fetch(
    `*[${PUBLIC_POST} && noIndex != true]{"slug": slug.current, "lastmod": coalesce(_updatedAt, publishedAt, _createdAt), canonicalUrl}`,
  )
  const cmsSlugs = new Set(cmsPosts.map((post) => post.slug))
  const posts = [
    ...cmsPosts
      .filter((post) => !post.canonicalUrl)
      .map((post) => ({slug: post.slug, lastmod: post.lastmod, changefreq: 'weekly'})),
    ...STATIC_POSTS.filter((post) => !cmsSlugs.has(post.slug)).map((post) => ({
      slug: post.slug,
      lastmod: post.date,
      changefreq: 'monthly',
    })),
  ]
  const latestPostDate = posts
    .map((post) => post.lastmod)
    .filter(Boolean)
    .sort((a, b) => Date.parse(b) - Date.parse(a))[0]

  return [
    {loc: `${SITE_URL}/blog/`, lastmod: latestPostDate, changefreq: 'daily', priority: '0.8'},
    ...posts.map((post) => ({
      loc: `${SITE_URL}/blog/${post.slug}/`,
      lastmod: post.lastmod,
      changefreq: post.changefreq,
      priority: '0.7',
    })),
  ]
}

export function renderSitemapUrl(entry) {
  const lastmod = lastmodDate(entry.lastmod)
  return `  <url>
    <loc>${xmlEsc(entry.loc)}</loc>
${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ''}    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
}

export function renderUrlset(entries) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map(renderSitemapUrl).join('\n')}
</urlset>
`
}
