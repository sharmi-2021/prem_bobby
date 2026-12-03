import {createClient} from '@sanity/client'
import {createImageUrlBuilder} from '@sanity/image-url'

export const SITE_URL = 'https://www.washingmachinerepairchennai.in'

export const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || '8bv04n8p',
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  apiVersion: '2025-02-19',
  // Read from the live API, not the API CDN, so a just-published post (SEO
  // fields included) is served immediately. The page responses themselves are
  // edge-cached for a short time, which keeps API traffic low.
  useCdn: false,
  // Only published documents — drafts never reach the website
  perspective: 'published',
})

const builder = createImageUrlBuilder(client)
export const imageUrl = (source) => builder.image(source).auto('format')

const imageFields = `{..., asset->{_id, url, metadata{dimensions{width, height}}}}`

const cardFields = `
  title,
  "slug": slug.current,
  "date": coalesce(publishedAt, _createdAt),
  "excerpt": coalesce(metaDescription, pt::text(body[_type == "block"][0...2])),
  "category": categories[0]->title,
  mainImage ${imageFields},
  "wordCount": length(string::split(pt::text(body), " "))
`

/**
 * A post is public only when it is published (perspective above), has a title
 * and slug, and its publish date is not in the future. Every public route —
 * listing, post page, related posts, sitemap and RSS — uses this same filter,
 * so a post can never be reachable on one route but missing from another.
 */
export const PUBLIC_POST = `_type == "post" && defined(slug.current) && defined(title) && (!defined(publishedAt) || publishedAt <= now())`

export const POSTS_QUERY = `*[${PUBLIC_POST}]
  | order(coalesce(publishedAt, _createdAt) desc) { ${cardFields} }`

// Raw opening text used as the meta-description fallback (truncated in JS — see lib/seo.js)
const introText = `pt::text(body[_type == "block"][0...2])`

export const POST_QUERY = `*[${PUBLIC_POST} && slug.current == $slug][0]{
  title,
  "slug": slug.current,
  "date": coalesce(publishedAt, _createdAt),
  "updated": _updatedAt,
  metaTitle,
  metaDescription,
  "introText": ${introText},
  focusKeyword,
  secondaryKeywords,
  canonicalUrl,
  noIndex,
  ogTitle,
  ogDescription,
  articleType,
  faqs[]{question, answer},
  mainImage ${imageFields},
  ogImage ${imageFields},
  "author": author->{name, image},
  "categories": categories[]->title,
  "wordCount": length(string::split(pt::text(body), " ")),
  body[]{
    ...,
    _type == "block" => {
      ...,
      markDefs[]{
        ...,
        _type == "internalLink" => {"slug": reference->slug.current}
      }
    },
    _type == "image" => ${imageFields}
  },
  "related": *[${PUBLIC_POST} && slug.current != $slug]
    | order(coalesce(publishedAt, _createdAt) desc)[0...2] { ${cardFields} }
}`

/**
 * Hand-written static posts that live as HTML files in /blog/<slug>/.
 * Vercel serves real files before rewrites, so these keep working and are
 * merged into the Sanity-powered listing.
 */
export const STATIC_POSTS = [
  {
    title: '5 Signs Your Washing Machine Needs Immediate Repair',
    slug: '5-signs-washing-machine-needs-repair',
    date: '2026-10-09T03:30:00Z',
    excerpt:
      "Loud banging, water that won't drain, a burning smell or leaks under the door — learn which warning signs mean you should stop using your machine and call a washing machine repair technician in Chennai right away.",
    category: 'Repair Guide',
    image: {src: '/assets/images/technician.png', alt: 'Technician inspecting a washing machine during a doorstep repair in Chennai', width: 1024, height: 1024},
    readMinutes: 6,
  },
  {
    title: 'How to Maintain Your Front Load Washing Machine for Long Life',
    slug: 'front-load-washing-machine-maintenance-tips',
    date: '2026-10-09T03:30:00Z',
    excerpt:
      'A simple weekly, monthly and yearly care routine for front loaders — door gasket, drain filter, detergent drawer and drum cleaning — to prevent odours, errors and costly repairs.',
    category: 'Maintenance',
    image: {src: '/assets/images/washing-machine-hero.jpg', alt: 'Front load washing machine in a clean laundry area', width: 1200, height: 896},
    readMinutes: 7,
  },
]

export const readMinutes = (wordCount) => Math.max(1, Math.round((wordCount || 0) / 200))
