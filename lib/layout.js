import {SITE_URL} from './sanity.js'
import {LOCAL_BUSINESS_SCHEMA} from './seo.js'

/** Escape text for HTML element content and attribute values. */
export const esc = (value = '') =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

/** JSON for <script type="application/ld+json"> — `<` escaped so content can't close the tag. */
export const jsonLd = (data) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`

export const formatDate = (iso, month = 'short') =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', {day: 'numeric', month, year: 'numeric', timeZone: 'Asia/Kolkata'})
    : ''

export const isoDate = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : '')

/**
 * Builds the <head> SEO tags. Every value is escaped here, so callers pass raw CMS strings.
 */
export function seoHead({
  title,
  description,
  canonical,
  keywords = [],
  robots = 'index,follow,max-image-preview:large',
  type = 'website',
  image,
  article,
  schema,
  socialTitle = title,
  socialDescription = description,
}) {
  const kw = keywords.filter(Boolean)
  const tags = [
    `<title>${esc(title)}</title>`,
    description && `<meta name="description" content="${esc(description)}" />`,
    kw.length && `<meta name="keywords" content="${esc(kw.join(', '))}" />`,
    `<meta name="robots" content="${esc(robots)}" />`,
    `<link rel="canonical" href="${esc(canonical)}" />`,
    `<meta property="og:type" content="${esc(type)}" />`,
    `<meta property="og:site_name" content="AllBrand Repair" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta property="og:title" content="${esc(socialTitle)}" />`,
    socialDescription && `<meta property="og:description" content="${esc(socialDescription)}" />`,
    `<meta property="og:url" content="${esc(canonical)}" />`,
    image && `<meta property="og:image" content="${esc(image.url)}" />`,
    image?.width && `<meta property="og:image:width" content="${image.width}" />`,
    image?.height && `<meta property="og:image:height" content="${image.height}" />`,
    image?.alt && `<meta property="og:image:alt" content="${esc(image.alt)}" />`,
    article?.published && `<meta property="article:published_time" content="${esc(article.published)}" />`,
    article?.modified && `<meta property="article:modified_time" content="${esc(article.modified)}" />`,
    article?.section && `<meta property="article:section" content="${esc(article.section)}" />`,
    ...(article?.tags || []).filter(Boolean).map((t) => `<meta property="article:tag" content="${esc(t)}" />`),
    `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${esc(socialTitle)}" />`,
    socialDescription && `<meta name="twitter:description" content="${esc(socialDescription)}" />`,
    image && `<meta name="twitter:image" content="${esc(image.url)}" />`,
    image?.alt && `<meta name="twitter:image:alt" content="${esc(image.alt)}" />`,
    schema && jsonLd(schema),
  ]
  return tags.filter(Boolean).join('\n    ')
}

// The publisher entity is the Chennai LocalBusiness (a subtype of Organization).
export const ORG_SCHEMA = LOCAL_BUSINESS_SCHEMA

const WA_LINK =
  'https://wa.me/917358535554?text=Hello%20Machine%20Service%2C%20I%20need%20washing%20machine%20repair%20service.'

/** Full page shell — same navbar, mobile nav, footer and FABs as the static site. */
export function renderPage({head, body, scripts = [], footerPosts = []}) {
  return `<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1.0" />
    ${head}
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://cdn.sanity.io" />
    <link href="https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700;800&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="/css/main.css" />
    <link rel="stylesheet" href="/css/animations.css" />
    <link rel="stylesheet" href="/css/blog.css" />
    <link rel="icon" type="image/png" href="/assets/images/favicon.png" />
    <link rel="alternate" type="application/rss+xml" title="AllBrand Repair Blog" href="/blog/feed.xml" />
</head>

<body>
    <!-- NAVBAR -->
    <nav class="navbar" id="navbar">
        <div class="container">
            <a href="/" class="nav-logo"><img src="/assets/images/logo.jpg" alt="AllBrand Repair Logo" class="logo-img"><div class="logo-text">AllBrand <span>Repair</span></div></a>
            <ul class="nav-links">
                <li><a href="/#services">Services</a></li>
                <li><a href="/#why-us">Why Us</a></li>
                <li><a href="/#how-it-works">How It Works</a></li>
                <li><a href="/#testimonials">Reviews</a></li>
                <li><a href="/blog/" class="active">Blogs</a></li>
                <li><a href="/tracking.html">Track Booking</a></li>
            </ul>
            <div class="nav-cta">
                <a href="tel:7358535554" class="btn btn-secondary btn-sm">📞 Call Now</a>
                <a href="/booking.html" class="btn btn-primary btn-sm">Book Service</a>
            </div>
            <div class="hamburger" id="hamburger">
                <span></span><span></span><span></span>
            </div>
        </div>
    </nav>

    <!-- MOBILE NAV -->
    <div class="mobile-nav" id="mobileNav">
        <button class="mobile-nav-close" id="mobileNavClose">✕</button>
        <a href="/#services">Services</a>
        <a href="/#why-us">Why Choose Us</a>
        <a href="/#how-it-works">How It Works</a>
        <a href="/#testimonials">Reviews</a>
        <a href="/blog/" style="color:#60A5FA;">Blogs</a>
        <a href="/tracking.html">Track Booking</a>
        <a href="/booking.html" style="color:var(--accent);font-weight:700;margin-top:16px;">📋 Book Service</a>
        <a href="tel:7358535554" style="color:#60A5FA;font-weight:700;">📞 +91 73585 35554</a>
    </div>
    <div class="overlay-bg" id="overlayBg"></div>

${body}

    <!-- FOOTER -->
    <footer class="footer">
        <div class="container">
            <div class="footer-grid">
                <div class="footer-brand">
                    <div class="footer-logo"><img src="/assets/images/logo.jpg" alt="AllBrand Repair Logo" class="logo-img"><div class="logo-text" style="font-family:'Poppins',sans-serif;font-weight:700;font-size:1.25rem;color:#FFFFFF;display:flex;align-items:center;gap:4px;margin:0;">AllBrand <span style="font-weight:300;color:#94A3B8;">Repair</span></div></div>
                    <p>Chennai's most trusted washing machine service for all major brands. Professional, affordable, and guaranteed doorstep service.</p>
                    <div class="footer-social">
                        <a href="${WA_LINK}" class="social-icon" aria-label="WhatsApp" target="_blank" rel="noopener">💬</a>
                    </div>
                </div>
                <div class="footer-col">
                    <h4>Brand Service Pages</h4>
                    <ul>
                        <li><a href="/samsung-washing-machine-repair-chennai/">Samsung Service</a></li>
                        <li><a href="/lg-washing-machine-repair-chennai/">LG Service</a></li>
                        <li><a href="/ifb-washing-machine-repair-chennai/">IFB Service</a></li>
                        <li><a href="/bosch-washing-machine-repair-chennai/">Bosch Service</a></li>
                        <li><a href="/whirlpool-washing-machine-repair-chennai/">Whirlpool Service</a></li>
                    </ul>
                </div>
                <div class="footer-col">
                    <h4>Quick Links</h4>
                    <ul>
                        <li><a href="/#services">Our Services</a></li>
                        <li><a href="/blog/">Blog</a></li>
${footerPosts.map((post) => `                        <li><a href="/blog/${encodeURIComponent(post.slug)}/">${esc(post.title)}</a></li>`).join('\n')}
                        <li><a href="/booking.html">Book Service</a></li>
                        <li><a href="/tracking.html">Track Booking</a></li>
                    </ul>
                </div>
                <div class="footer-col">
                    <h4>Contact Us</h4>
                    <div class="footer-contact-item">
                        <span class="ci">📞</span>
                        <div><span>Phone / WhatsApp</span><a href="tel:7358535554">+91 73585 35554</a></div>
                    </div>
                    <div class="footer-contact-item">
                        <span class="ci">📍</span>
                        <div><span>Service Area</span><p>Chennai &amp; Surrounding Areas</p></div>
                    </div>
                    <div class="footer-contact-item">
                        <span class="ci">🕐</span>
                        <div><span>Working Hours</span><p>Mon–Sun: 8:00 AM – 8:00 PM</p></div>
                    </div>
                </div>
            </div>
            <div class="footer-bottom">
                <p>© ${new Date().getFullYear()} AllBrand Repair. All rights reserved.</p>
                <p>Samsung · LG · IFB · Bosch · Whirlpool Washing Machine Service | Chennai</p>
            </div>
        </div>
    </footer>

    <!-- FLOATING ACTION BUTTONS -->
    <div class="fab-container">
        <a href="${WA_LINK}" target="_blank" rel="noopener" class="fab fab-wa" aria-label="WhatsApp">💬<span class="fab-tooltip">WhatsApp Us</span></a>
        <a href="tel:7358535554" class="fab fab-call" aria-label="Call Now">📞<span class="fab-tooltip">Call Now</span></a>
    </div>

    <script src="/js/main.js"></script>
${scripts.map((s) => `    <script src="${esc(s)}"></script>`).join('\n')}
</body>

</html>`
}

/** Shared "Book Service" CTA block. */
export const ctaBlock = (heading, text) => `
                <section class="post-cta" aria-label="Book a repair">
                    <div>
                        <h2>${esc(heading)}</h2>
                        <p>${esc(text)}</p>
                    </div>
                    <div class="post-cta-btns">
                        <a href="/booking.html" class="btn btn-primary">📋 Book Service</a>
                        <a href="tel:7358535554" class="btn btn-secondary">📞 Call Now</a>
                    </div>
                </section>`

/** Blog card used on the listing and in "Keep reading". */
export function blogCard(post, {featured = false, headingTag = 'h2', delay = 0, imgHtml}) {
  const href = `/blog/${encodeURIComponent(post.slug)}/`
  return `
                <article class="blog-card${featured ? ' featured' : ''} reveal${delay ? ` delay-${delay}` : ''}">
                    <a href="${href}" class="blog-card-thumb" tabindex="-1" aria-hidden="true">${imgHtml}</a>
                    <div class="blog-card-body">
                        <div class="blog-card-meta">
                            ${post.category ? `<span class="post-tag">${esc(post.category)}</span>` : ''}
                            <time datetime="${isoDate(post.date)}">${formatDate(post.date)}</time>
                            <span>· ${post.readMinutes} min read</span>
                        </div>
                        <${headingTag}><a href="${href}">${esc(post.title)}</a></${headingTag}>
                        <p>${esc(post.excerpt || '')}</p>
                        <a href="${href}" class="btn btn-primary btn-sm">Read More →</a>
                    </div>
                </article>`
}

export const notFoundPage = () =>
  renderPage({
    head: seoHead({
      title: 'Post not found | AllBrand Repair Blog',
      canonical: `${SITE_URL}/blog/`,
      robots: 'noindex,follow',
    }),
    body: `
    <header class="blog-hero">
        <div class="container">
            <div class="hero-badge">404</div>
            <h1>Post <span class="highlight">not found</span></h1>
            <p class="lead">This article may have been moved or unpublished.</p>
            <p style="margin-top:28px;"><a href="/blog/" class="btn btn-primary">← Back to the blog</a></p>
        </div>
    </header>`,
  })
