// Local preview that mimics Vercel routing:
//   1. real files win (including /dir/ -> /dir/index.html)
//   2. then the rewrites in vercel.json (/blog/ and /blog/:slug/ -> /api functions)
// Usage: npm run dev   (PORT env var to change the port)
import http from 'node:http'
import {readFile, stat} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import blogHandler from '../api/blog.js'
import postHandler from '../api/blog-post.js'
import fullSitemapHandler from '../api/sitemap.js'
import sitemapHandler from '../api/blog-sitemap.js'
import feedHandler from '../api/blog-feed.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PORT = Number(process.env.PORT) || 8000
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
}

async function serveFile(pathname, res) {
  let file = path.join(ROOT, decodeURIComponent(pathname))
  if (!file.startsWith(ROOT)) return false
  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html')
    const body = await readFile(file)
    res.writeHead(200, {'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream'})
    res.end(body)
    return true
  } catch {
    return false
  }
}

http
  .createServer(async (req, res) => {
    const {pathname} = new URL(req.url, `http://localhost:${PORT}`)
    try {
      if (!pathname.startsWith('/api/') && !pathname.startsWith('/node_modules/') && (await serveFile(pathname, res))) return
      // Same order and behaviour as the rewrites in vercel.json
      const query = Object.fromEntries(new URL(req.url, 'http://localhost').searchParams)
      if (pathname === '/sitemap.xml') return await fullSitemapHandler(req, res)
      if (pathname === '/blog-sitemap.xml') return await sitemapHandler(req, res)
      if (pathname === '/blog/feed.xml') return await feedHandler(req, res)
      if (pathname === '/blog/') return await blogHandler(req, res)
      if (pathname === '/blog') {
        req.query = {...query, redirect: '1'}
        return await blogHandler(req, res)
      }
      const m = pathname.match(/^\/blog\/([^/]+)(\/?)$/)
      if (m) {
        req.query = {...query, slug: m[1], ...(m[2] ? {} : {redirect: '1'})}
        return await postHandler(req, res)
      }
      res.writeHead(404, {'Content-Type': 'text/plain'}).end('Not found')
    } catch (err) {
      console.error(err)
      res.writeHead(500).end('Server error')
    }
  })
  .listen(PORT, () => console.log(`Preview running at http://localhost:${PORT}/`))
