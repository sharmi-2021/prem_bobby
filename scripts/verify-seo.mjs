// Checks that the website serves the latest PUBLISHED Sanity SEO values.
//
// Usage (from the Washing-machine--main folder):
//   node scripts/verify-seo.mjs                          # checks the live site
//   node scripts/verify-seo.mjs http://localhost:8001    # checks a local preview
//
// Exit code 0 = everything matches, 1 = something is missing or stale.
import {client, SITE_URL} from '../lib/sanity.js'
import {resolvePostSeo} from '../lib/seo.js'

const BASE = (process.argv[2] || SITE_URL).replace(/\/+$/, '')
let failures = 0

const unescape = (s = '') =>
  s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const metaContent = (html, attr, key) =>
  unescape(html.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`))?.[1] ?? '')
const check = (label, actual, expected) => {
  const ok = actual === expected
  if (!ok) failures++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : `\n        page:      ${JSON.stringify(actual)}\n        published: ${JSON.stringify(expected)}`}`)
}

async function get(path) {
  const res = await fetch(`${BASE}${path}`, {headers: {'cache-control': 'no-cache'}})
  return {status: res.status, cache: res.headers.get('cache-control'), age: res.headers.get('age'), body: await res.text()}
}

const posts = await client.fetch(`*[_type == "post" && defined(slug.current)]{
  title, metaTitle, metaDescription, "introText": pt::text(body[_type == "block"][0...2]),
  ogTitle, ogDescription, noIndex, focusKeyword, secondaryKeywords, canonicalUrl,
  "slug": slug.current, _updatedAt, seoScore
}`)
console.log(`Checking ${posts.length} published post(s) on ${BASE}\n`)

for (const post of posts) {
  const path = `/blog/${post.slug}/`
  const page = await get(path)
  console.log(`== ${path}  (HTTP ${page.status}, cache-control: ${page.cache ?? '-'}, age: ${page.age ?? '0'}s)`)
  check('page responds 200', page.status, 200)
  if (page.status !== 200) continue

  const seo = resolvePostSeo(post)
  const html = page.body
  check('<title>', unescape(html.match(/<title>([\s\S]*?)<\/title>/)?.[1]), seo.metaTitle)
  check('meta description', metaContent(html, 'name', 'description'), seo.metaDescription)
  check('og:title', metaContent(html, 'property', 'og:title'), seo.ogTitle)
  check('og:description', metaContent(html, 'property', 'og:description'), seo.ogDescription)
  check('twitter:title', metaContent(html, 'name', 'twitter:title'), seo.ogTitle)
  check('robots', metaContent(html, 'name', 'robots'), seo.robots)
  check(
    'keywords',
    metaContent(html, 'name', 'keywords'),
    [post.focusKeyword, ...(post.secondaryKeywords || [])].filter(Boolean).join(', '),
  )
  check(
    'canonical',
    html.match(/<link rel="canonical" href="([^"]+)"/)?.[1],
    post.canonicalUrl || `${SITE_URL}/blog/${post.slug}/`,
  )
  check('article:modified_time (latest publish)', metaContent(html, 'property', 'article:modified_time'), post._updatedAt)

  const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1]
  let types = []
  try {
    types = JSON.parse(ld)['@graph'].map((n) => n['@type'])
  } catch {
    /* reported below */
  }
  check('JSON-LD has LocalBusiness + Service', ['LocalBusiness', 'Service'].every((t) => types.includes(t)), true)
  console.log(`      (SEO score in Sanity: ${post.seoScore ?? 'not saved yet'} — Studio only, not shown on the page)\n`)
}

const sitemap = await get('/blog-sitemap.xml')
check('/blog-sitemap.xml responds 200', sitemap.status, 200)
for (const post of posts.filter((p) => !p.noIndex && !p.canonicalUrl)) {
  check(`sitemap lists /blog/${post.slug}/`, sitemap.body.includes(`/blog/${post.slug}/`), true)
}

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed — the site serves the latest published SEO values.')
process.exit(failures ? 1 : 0)
