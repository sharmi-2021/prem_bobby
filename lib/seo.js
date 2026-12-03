import {SITE_URL} from './sanity.js'

/*
 * Render-time SEO fallbacks + structured data for the Sanity blog.
 * Empty CMS fields fall back HERE, at render time — nothing is ever written
 * back to Sanity. Keep the fallback rules in sync with
 * studio/seo/analyzeSeo.js (SEO_FALLBACKS), which previews them in the Studio.
 */

export const META_DESCRIPTION_MAX = 160

export function truncateAtWord(text = '', max = META_DESCRIPTION_MAX) {
  const clean = String(text).replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s.,;:–-]+$/, '')}…`
}

const ARTICLE_TYPES = new Set(['BlogPosting', 'Article', 'NewsArticle'])

/** Resolves every SEO value for a post, preferring what the editor typed. */
export function resolvePostSeo(post) {
  const metaTitle = post.metaTitle?.trim() || post.title || ''
  const metaDescription = post.metaDescription?.trim() || truncateAtWord(post.introText || '')
  return {
    metaTitle,
    metaDescription,
    ogTitle: post.ogTitle?.trim() || metaTitle,
    ogDescription: post.ogDescription?.trim() || metaDescription,
    robots: post.noIndex ? 'noindex,follow' : 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1',
    articleType: ARTICLE_TYPES.has(post.articleType) ? post.articleType : 'BlogPosting',
    faqs: (post.faqs || []).filter((f) => f?.question?.trim() && f?.answer?.trim()),
  }
}

/**
 * The business behind the site, as LocalBusiness (a subtype of Organization,
 * so it is also valid as an article `publisher`). Same @id is reused across
 * blog pages so Google merges it into one entity.
 */
export const BUSINESS_ID = `${SITE_URL}/#org`
export const SERVICE_ID = `${SITE_URL}/#washing-machine-repair`

export const LOCAL_BUSINESS_SCHEMA = {
  '@type': 'LocalBusiness',
  '@id': BUSINESS_ID,
  name: 'AllBrand Repair',
  url: `${SITE_URL}/`,
  logo: {'@type': 'ImageObject', url: `${SITE_URL}/assets/images/logo.jpg`},
  image: `${SITE_URL}/assets/images/washing-machine-hero.jpg`,
  telephone: '+917358535554',
  priceRange: '₹₹',
  address: {'@type': 'PostalAddress', addressLocality: 'Chennai', addressRegion: 'Tamil Nadu', addressCountry: 'IN'},
  areaServed: {'@type': 'City', name: 'Chennai'},
  openingHoursSpecification: {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    opens: '08:00',
    closes: '20:00',
  },
}

export const SERVICE_SCHEMA = {
  '@type': 'Service',
  '@id': SERVICE_ID,
  name: 'Washing Machine Repair & Service in Chennai',
  serviceType: 'Washing machine repair',
  description:
    'Same-day doorstep washing machine repair and service in Chennai for Samsung, LG, IFB, Bosch and Whirlpool — front load, top load and semi-automatic.',
  provider: {'@id': BUSINESS_ID},
  areaServed: {'@type': 'City', name: 'Chennai'},
  url: `${SITE_URL}/booking.html`,
}

export const faqSchema = (faqs, url) =>
  faqs.length
    ? {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {'@type': 'Answer', text: f.answer},
        })),
      }
    : null
