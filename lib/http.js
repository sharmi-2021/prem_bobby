/** Reads a query parameter from a Vercel (req.query) or plain Node request. */
export const getParam = (req, name) =>
  req.query?.[name] ?? new URL(req.url || '/', 'http://localhost').searchParams.get(name) ?? ''

/**
 * Permanent redirect to the one canonical URL form (lowercase, trailing slash).
 * Keeps campaign/tracking parameters but drops the internal routing ones.
 */
export function redirectToCanonical(req, res, pathname) {
  const params = new URL(req.url || '/', 'http://localhost').searchParams
  const keep = new URLSearchParams()
  for (const [key, value] of params) if (key !== 'slug' && key !== 'redirect') keep.append(key, value)
  const qs = keep.toString()
  res.statusCode = 308
  res.setHeader('Location', qs ? `${pathname}?${qs}` : pathname)
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400')
  res.end()
}
