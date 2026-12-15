import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {getBlogSitemapEntries, renderSitemapUrl} from '../lib/sitemap.js'

const STATIC_SITEMAP_PATH = fileURLToPath(new URL('../sitemap-pages.xml', import.meta.url))
const STATIC_LOC_PATTERN = /<loc>([\s\S]*?)<\/loc>/g

const decodeXml = (value) =>
  value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")

export default async function handler(req, res) {
  try {
    const [staticSitemap, blogEntries] = await Promise.all([
      readFile(STATIC_SITEMAP_PATH, 'utf8'),
      getBlogSitemapEntries(),
    ])
    if (!/<\/urlset>\s*$/.test(staticSitemap)) throw new Error('Static sitemap is not a valid URL set')

    const staticLocs = new Set(
      [...staticSitemap.matchAll(STATIC_LOC_PATTERN)].map((match) => decodeXml(match[1].trim())),
    )
    const additions = blogEntries
      .filter((entry) => !staticLocs.has(entry.loc))
      .map(renderSitemapUrl)
      .join('\n')
    const xml = staticSitemap.replace(/<\/urlset>\s*$/, `${additions}\n</urlset>\n`)

    res.statusCode = 200
    res.setHeader('Content-Type', 'application/xml; charset=utf-8')
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600')
    res.end(xml)
  } catch (err) {
    console.error('Sitemap generation failed', err)
    res.statusCode = 503
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.end('Sitemap generation failed')
  }
}
