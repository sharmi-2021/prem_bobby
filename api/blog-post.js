import {client, POST_QUERY, STATIC_POSTS, SITE_URL, imageUrl, readMinutes} from '../lib/sanity.js'
import {renderPage, seoHead, blogCard, ctaBlock, esc, formatDate, isoDate, notFoundPage} from '../lib/layout.js'
import {resolvePostSeo, faqSchema, LOCAL_BUSINESS_SCHEMA, SERVICE_SCHEMA, BUSINESS_ID, SERVICE_ID} from '../lib/seo.js'
import {renderBody, sanityImg} from '../lib/portableText.js'
import {getParam, redirectToCanonical} from '../lib/http.js'

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i
const PAGE_CACHE = 'public, max-age=0, s-maxage=30, stale-while-revalidate=30'

const getSlug = (req) => req.query?.slug ?? new URL(req.url, 'http://localhost').searchParams.get('slug') ?? ''

const isHttpUrl = (url) => {
  try {
    return ['http:', 'https:'].includes(new URL(url).protocol)
  } catch {
    return false
  }
}

function send(res, status, html, cache) {
  res.statusCode = status
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', cache)
  res.end(html)
}

export default async function handler(req, res) {
  const slug = String(getSlug(req)).replace(/\/+$/, '')
  if (!SLUG_RE.test(slug)) return send(res, 404, notFoundPage(), 'public, s-maxage=60')

  // One URL per post: /blog/<lowercase-slug>/ — every other form gets a 308 to it.
  // (vercel.json routes the no-trailing-slash form here with redirect=1; the
  // target always ends in "/", which matches the non-redirecting rule — no loops.)
  const canonicalSlug = slug.toLowerCase()
  if (getParam(req, 'redirect') === '1' || slug !== canonicalSlug) {
    return redirectToCanonical(req, res, `/blog/${canonicalSlug}/`)
  }

  let post
  try {
    post = await client.fetch(POST_QUERY, {slug})
  } catch (err) {
    console.error('Sanity fetch failed', err)
    return send(res, 503, notFoundPage(), 'no-store')
  }
  if (!post) return send(res, 404, notFoundPage(), 'public, s-maxage=60')

  // ===== SEO values: editor's CMS values first, render-time fallbacks only when empty =====
  const url = `${SITE_URL}/blog/${post.slug}/`
  const canonical = post.canonicalUrl && isHttpUrl(post.canonicalUrl) ? post.canonicalUrl : url
  const seo = resolvePostSeo(post)
  const seoTitle = seo.metaTitle
  const description = seo.metaDescription
  const keywords = [post.focusKeyword, ...(post.secondaryKeywords || [])].filter(Boolean)
  const shareSource = post.ogImage?.asset ? post.ogImage : post.mainImage
  const shareImage = shareSource?.asset
    ? {
        url: imageUrl(shareSource).width(1200).height(630).fit('crop').url(),
        width: 1200,
        height: 630,
        alt: shareSource.alt || post.title,
      }
    : {url: `${SITE_URL}/assets/images/washing-machine-hero.jpg`, width: 1200, height: 896, alt: post.title}
  const category = post.categories?.[0] || 'Blog'
  const minutes = readMinutes(post.wordCount)

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': seo.articleType,
        '@id': `${url}#article`,
        headline: post.title,
        description,
        image: {'@type': 'ImageObject', url: shareImage.url, width: shareImage.width, height: shareImage.height},
        datePublished: post.date,
        dateModified: post.updated || post.date,
        author: post.author?.name
          ? {'@type': 'Person', name: post.author.name}
          : {'@type': 'Organization', name: 'AllBrand Repair', url: `${SITE_URL}/`},
        publisher: {'@id': BUSINESS_ID},
        about: {'@id': SERVICE_ID},
        mainEntityOfPage: {'@type': 'WebPage', '@id': canonical},
        isPartOf: {'@id': `${SITE_URL}/blog/#blog`},
        articleSection: category,
        inLanguage: 'en-IN',
        wordCount: post.wordCount,
        keywords,
      },
      LOCAL_BUSINESS_SCHEMA,
      SERVICE_SCHEMA,
      faqSchema(seo.faqs, url),
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {'@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/`},
          {'@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog/`},
          {'@type': 'ListItem', position: 3, name: post.title, item: url},
        ],
      },
    ].filter(Boolean),
  }

  // Visible FAQ section — required for FAQPage schema to be eligible
  const faqHtml = seo.faqs.length
    ? `
                <section class="post-faq" aria-labelledby="faq-heading">
                    <h2 id="faq-heading">Frequently asked questions</h2>
${seo.faqs.map((f) => `                    <details class="faq-item"><summary>${esc(f.question)}</summary><p>${esc(f.answer)}</p></details>`).join('\n')}
                </section>`
    : ''

  // ===== Body =====
  const {html: bodyHtml, toc} = renderBody(post.body)
  const tocHtml =
    toc.length >= 3
      ? `
                    <nav class="toc" aria-label="Table of contents">
                        <div class="toc-title">In this article</div>
                        <ol>${toc.map((h) => `<li><a href="#${esc(h.id)}">${esc(h.text)}</a></li>`).join('')}</ol>
                    </nav>`
      : ''
  const cover = post.mainImage?.asset
    ? `<figure class="post-cover">${sanityImg(post.mainImage, {sizes: '(max-width: 1024px) 100vw, 760px', loading: 'eager', priority: true})}</figure>`
    : ''

  // Related: other CMS posts first, topped up with the static posts
  const related = [
    ...(post.related || []).map((p) => ({...p, readMinutes: readMinutes(p.wordCount), img: sanityImg(p.mainImage, {sizes: '(max-width: 768px) 100vw, 440px', widths: [400, 800]})})),
    ...STATIC_POSTS.filter((p) => p.slug !== post.slug).map((p) => ({
      ...p,
      img: `<img src="${esc(p.image.src)}" alt="" width="${p.image.width}" height="${p.image.height}" loading="lazy" />`,
    })),
  ].slice(0, 2)

  const authorName = post.author?.name || 'AllBrand Repair Team'

  const html = renderPage({
    footerPosts: related,
    head: seoHead({
      title: seoTitle,
      description,
      socialTitle: seo.ogTitle,
      socialDescription: seo.ogDescription,
      canonical,
      keywords,
      robots: seo.robots,
      type: 'article',
      image: shareImage,
      article: {published: post.date, modified: post.updated, section: category, tags: keywords},
      schema,
    }),
    scripts: ['/js/blog.js'],
    body: `
    <div class="read-progress" id="readProgress" aria-hidden="true"></div>

    <!-- POST HEADER -->
    <header class="blog-hero">
        <div class="container">
            <nav class="breadcrumb" aria-label="Breadcrumb">
                <a href="/">Home</a><span style="margin:0 8px;">›</span>
                <a href="/blog/">Blog</a><span style="margin:0 8px;">›</span>
                <span class="cur">${esc(post.categories?.[0] || 'Article')}</span>
            </nav>
            <div class="hero-badge">${esc(category)}</div>
            <h1>${esc(post.title)}</h1>
            ${post.metaDescription?.trim() ? `<p class="lead">${esc(post.metaDescription.trim())}</p>` : ''}
            <div class="post-meta">
                <span class="author"><img src="/assets/images/logo.jpg" alt="" width="36" height="36" />${esc(authorName)}</span>
                <span class="dot"></span>
                <time datetime="${isoDate(post.date)}">${formatDate(post.date, 'long')}</time>
                <span class="dot"></span>
                <span>${minutes} min read</span>
            </div>
        </div>
    </header>

    <!-- POST BODY -->
    <main class="post-wrap">
        <div class="container post-layout">
            <article>
                ${cover}
                <div class="post-content">${tocHtml}
${bodyHtml}${faqHtml}
                </div>

                <!-- SHARE -->
                <div class="share-bar">
                    <span class="share-label">Share this article:</span>
                    <a class="share-btn wa" data-share="wa" href="#" aria-label="Share on WhatsApp"><b>💬</b><span>WhatsApp</span></a>
                    <a class="share-btn fb" data-share="fb" href="#" aria-label="Share on Facebook"><b>f</b><span>Facebook</span></a>
                    <a class="share-btn x" data-share="x" href="#" aria-label="Share on X"><b>𝕏</b><span>X</span></a>
                    <a class="share-btn li" data-share="li" href="#" aria-label="Share on LinkedIn"><b>in</b><span>LinkedIn</span></a>
                    <button type="button" class="share-btn copy" data-copy-link aria-label="Copy link"><b>🔗</b><span>Copy link</span></button>
                </div>
${ctaBlock('Need help with your washing machine?', 'Book a certified technician — at your doorstep within 2 hours in Chennai. Free diagnosis, genuine parts, 90-day warranty.')}
            </article>

            <!-- SIDEBAR -->
            <aside class="post-sidebar">
                <div class="side-card book">
                    <h2 class="side-title">Need a repair today?</h2>
                    <p>Same-day doorstep service across Chennai.</p>
                    <ul>
                        <li>✅ Free diagnosis</li>
                        <li>⚡ 2-hour response</li>
                        <li>🛡️ 90-day warranty</li>
                        <li>🔧 All major brands</li>
                    </ul>
                    <a href="/booking.html" class="btn btn-primary">📋 Book Service</a>
                    <a href="tel:7358535554" class="btn btn-secondary">📞 +91 73585 35554</a>
                </div>
                <div class="side-card">
                    <h2 class="side-title">Brand repair pages</h2>
                    <ul class="side-links">
                        <li><a href="/samsung-washing-machine-repair-chennai/">Samsung washing machine repair</a></li>
                        <li><a href="/lg-washing-machine-repair-chennai/">LG washing machine repair</a></li>
                        <li><a href="/ifb-washing-machine-repair-chennai/">IFB washing machine repair</a></li>
                        <li><a href="/bosch-washing-machine-repair-chennai/">Bosch washing machine repair</a></li>
                        <li><a href="/whirlpool-washing-machine-repair-chennai/">Whirlpool washing machine repair</a></li>
                    </ul>
                </div>
            </aside>
        </div>
    </main>
${
  related.length
    ? `
    <!-- RELATED -->
    <section class="related section-padding">
        <div class="container">
            <h2 class="section-title">Keep reading</h2>
            <p class="section-subtitle">More guides from our technicians.</p>
            <div class="blog-grid">${related.map((p, i) => blogCard(p, {headingTag: 'h3', delay: i, imgHtml: p.img})).join('')}
            </div>
        </div>
    </section>`
    : ''
}`,
  })

  // Short edge cache: a published edit (SEO fields included) is live within ~1 minute.
  // (A long stale window made fresh edits look "reverted" on the live site.)
  send(res, 200, html, PAGE_CACHE)
}
