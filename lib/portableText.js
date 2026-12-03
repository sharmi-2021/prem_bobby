import {toHTML, escapeHTML, uriLooksSafe} from '@portabletext/to-html'
import {imageUrl, SITE_URL} from './sanity.js'

const SITE_HOST = new URL(SITE_URL).hostname.replace(/^www\./, '')

const slugify = (text) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'section'

const plainText = (block) => (block.children || []).map((c) => c.text || '').join('')

const isSameSite = (href) => {
  if (href.startsWith('/') || href.startsWith('#')) return true
  try {
    return new URL(href).hostname.replace(/^www\./, '') === SITE_HOST
  } catch {
    return false
  }
}

const attr = (value) => escapeHTML(String(value))

/** Responsive <img> for a Sanity image (asset must be dereferenced). */
export function sanityImg(image, {sizes = '100vw', widths = [480, 800, 1200, 1600], loading = 'lazy', priority = false} = {}) {
  if (!image?.asset) return ''
  const dims = image.asset.metadata?.dimensions
  const maxW = Math.max(...widths)
  const height = dims ? Math.round((maxW * dims.height) / dims.width) : undefined
  const srcset = widths.map((w) => `${imageUrl(image).width(w).url()} ${w}w`).join(', ')
  return `<img src="${attr(imageUrl(image).width(1200).url())}" srcset="${attr(srcset)}" sizes="${attr(sizes)}" alt="${attr(image.alt || '')}" width="${maxW}"${height ? ` height="${height}"` : ''} loading="${loading}"${priority ? ' fetchpriority="high"' : ''} decoding="async" />`
}

/**
 * Renders Portable Text to HTML.
 * Returns {html, toc} — toc lists H2s with their anchor ids.
 */
export function renderBody(body = []) {
  const blocks = Array.isArray(body) ? body : []
  const toc = []
  const usedIds = new Map()
  const idFor = (block) => {
    const base = slugify(plainText(block))
    const n = usedIds.get(base) || 0
    usedIds.set(base, n + 1)
    return n ? `${base}-${n + 1}` : base
  }

  const heading = (tag) => ({value, children}) => {
    const id = idFor(value)
    if (tag === 'h2') toc.push({id, text: plainText(value)})
    return `<${tag} id="${attr(id)}">${children}</${tag}>`
  }

  const html = toHTML(blocks, {
    components: {
      block: {
        // The page title is the only <h1>; demote any H1 in the body
        h1: heading('h2'),
        h2: heading('h2'),
        h3: heading('h3'),
        h4: ({children}) => `<h4>${children}</h4>`,
        blockquote: ({children}) => `<blockquote>${children}</blockquote>`,
        normal: ({children}) => (children ? `<p>${children}</p>` : ''),
      },
      marks: {
        link: ({value, children}) => {
          const href = value?.href || ''
          if (!href || !uriLooksSafe(href)) return children
          const internal = isSameSite(href)
          const rel = [value.nofollow && !internal && 'nofollow', value.blank && 'noopener', !internal && 'noreferrer']
            .filter(Boolean)
            .join(' ')
          return `<a href="${attr(href)}"${value.blank ? ' target="_blank"' : ''}${rel ? ` rel="${rel}"` : ''}>${children}</a>`
        },
        internalLink: ({value, children}) => {
          const href = value?.slug
            ? `/blog/${encodeURIComponent(value.slug)}/`
            : value?.path?.startsWith('/')
              ? value.path
              : null
          return href ? `<a href="${attr(href)}">${children}</a>` : children
        },
      },
      types: {
        image: ({value}) => {
          const img = sanityImg(value, {sizes: '(max-width: 1024px) 100vw, 760px'})
          if (!img) return ''
          const caption = value.caption ? `<figcaption>${escapeHTML(value.caption)}</figcaption>` : ''
          return `<figure class="post-figure">${img}${caption}</figure>`
        },
      },
      // Unknown block types are skipped instead of printing warnings into the page
      unknownType: () => '',
    },
    onMissingComponent: false,
  })

  return {html, toc}
}
