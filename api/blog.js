import {client, POSTS_QUERY, STATIC_POSTS, SITE_URL, readMinutes} from '../lib/sanity.js'
import {renderPage, seoHead, blogCard, ctaBlock, esc, ORG_SCHEMA} from '../lib/layout.js'
import {sanityImg} from '../lib/portableText.js'
import {getParam, redirectToCanonical} from '../lib/http.js'

const staticImg = ({src, alt, width, height}, eager) =>
  `<img src="${esc(src)}" alt="${esc(alt)}" width="${width}" height="${height}" loading="${eager ? 'eager' : 'lazy'}" />`

export default async function handler(req, res) {
  // /blog -> /blog/ (single canonical URL for the listing)
  if (getParam(req, 'redirect') === '1') return redirectToCanonical(req, res, '/blog/')

  let cmsPosts = []
  try {
    cmsPosts = await client.fetch(POSTS_QUERY)
  } catch (err) {
    // Sanity unavailable: still render the static posts rather than an error page
    console.error('Sanity fetch failed', err)
  }

  const cmsSlugs = new Set(cmsPosts.map((p) => p.slug))
  const posts = [
    ...cmsPosts.map((p) => ({...p, readMinutes: readMinutes(p.wordCount), source: 'cms'})),
    ...STATIC_POSTS.filter((p) => !cmsSlugs.has(p.slug)).map((p) => ({...p, source: 'static'})),
  ].sort((a, b) => new Date(b.date) - new Date(a.date))

  const cards = posts
    .map((post, i) => {
      const eager = i === 0
      const imgHtml =
        post.source === 'cms'
          ? sanityImg(post.mainImage, {
              sizes: i === 0 ? '(max-width: 768px) 100vw, 600px' : '(max-width: 768px) 100vw, 400px',
              widths: [400, 800, 1200],
              loading: eager ? 'eager' : 'lazy',
            })
          : staticImg(post.image, eager)
      return blogCard(post, {featured: i === 0, delay: Math.min(i, 3), imgHtml})
    })
    .join('')

  const canonical = `${SITE_URL}/blog/`
  const description =
    "Expert washing machine repair tips, maintenance guides and troubleshooting advice from Chennai's certified technicians. Samsung, LG, IFB, Bosch & Whirlpool."

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Blog',
        '@id': `${canonical}#blog`,
        name: 'AllBrand Repair Blog',
        description,
        url: canonical,
        inLanguage: 'en-IN',
        publisher: {'@id': ORG_SCHEMA['@id']},
        blogPost: posts.map((p) => ({
          '@type': 'BlogPosting',
          headline: p.title,
          url: `${SITE_URL}/blog/${p.slug}/`,
          datePublished: p.date,
        })),
      },
      ORG_SCHEMA,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {'@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/`},
          {'@type': 'ListItem', position: 2, name: 'Blog', item: canonical},
        ],
      },
    ],
  }

  const html = renderPage({
    footerPosts: posts.slice(0, 2),
    head: seoHead({
      title: 'Washing Machine Repair Tips & Guides | AllBrand Repair Chennai Blog',
      description,
      canonical,
      keywords: ['washing machine repair tips', 'washing machine maintenance Chennai', 'front load washing machine care', 'washing machine repair Chennai blog'],
      image: {url: `${SITE_URL}/assets/images/washing-machine-hero.jpg`, width: 1200, height: 896},
      schema,
    }),
    body: `
    <!-- HERO -->
    <header class="blog-hero">
        <div class="container">
            <nav class="breadcrumb" aria-label="Breadcrumb">
                <a href="/">Home</a><span style="margin:0 8px;">›</span>
                <span class="cur">Blog</span>
            </nav>
            <div class="hero-badge">🛠️ Tips from Chennai's certified technicians</div>
            <h1>Washing Machine <span class="highlight">Repair &amp; Care Blog</span></h1>
            <p class="lead">Practical repair advice, maintenance checklists and troubleshooting guides for Samsung, LG, IFB, Bosch and Whirlpool washing machines — written by the technicians who fix them every day across Chennai.</p>
        </div>
    </header>

    <!-- LISTING -->
    <main class="blog-listing section-padding">
        <div class="container">
            <div class="blog-grid">${cards || '<p>No posts yet — check back soon.</p>'}
            </div>
${ctaBlock('Machine acting up right now?', 'Certified technicians at your doorstep within 2 hours, anywhere in Chennai. Free diagnosis, 90-day warranty.')}
        </div>
    </main>`,
  })

  res.statusCode = 200
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  // Edge-cache for 60s, then serve stale while refreshing — new posts appear within ~1 minute
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=30')
  res.end(html)
}
