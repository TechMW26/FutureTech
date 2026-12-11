import { readFile, stat } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'

// Bounded smoke audit, not a load generator or a substitute for field Web Vitals.
const live = process.argv.includes('--live')
const results = { timestamp: new Date().toISOString(), bundles: [], requests: [], failures: [] }
const manifest = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'))
for (const entry of Object.values(manifest).filter(e => e.isEntry || e.src === 'src/pages/HomePage.jsx')) {
  const data = await readFile('dist/' + entry.file)
  const gzipBytes = gzipSync(data).length
  results.bundles.push({ file: entry.file, bytes: data.length, gzipBytes })
  if (gzipBytes > 110000) results.failures.push(`Entry exceeds 110 KB gzip: ${entry.file}`)
}
const config = JSON.parse(await readFile('vercel.json', 'utf8'))
if (!config.headers.some(rule => rule.source.includes('images|fonts') && rule.headers.some(h => h.key === 'Cache-Control' && !h.value.includes('no-store')))) results.failures.push('Public media caching rule missing')
if (live) {
  const paths = ['/', '/work', '/contact', '/insights', '/api/posts?limit=8', '/directors/aviraj-sharma-hero.webp', '/directors/aviraj-sharma-hero.webp', '/api/admin']
  for (const path of paths) {
    const start = performance.now()
    try {
      const response = await fetch('https://www.mwfuturetech.com' + path, { signal: AbortSignal.timeout(15000) })
      const headersMs = Math.round(performance.now() - start)
      const body = await response.arrayBuffer()
      const cache = response.headers.get('cache-control') || ''
      results.requests.push({ path, status: response.status, headersMs, totalMs: Math.round(performance.now() - start), bytes: body.byteLength, cache, edge: response.headers.get('x-vercel-cache') })
      if (!path.startsWith('/api/admin') && !response.ok) results.failures.push(`${path}: HTTP ${response.status}`)
      if (path.startsWith('/api/admin') && !cache.includes('no-store')) results.failures.push('Admin response must remain no-store')
      if (path.endsWith('.webp') && cache.includes('no-store')) results.failures.push('Public media still no-store')
      if (path.startsWith('/api/posts') && cache.includes('no-store')) results.failures.push('Public feed still no-store')
    } catch (error) { results.failures.push(`${path}: ${error.name}`) }
  }
}
// Make an accidentally missing built output fail rather than claiming a pass.
await stat('dist/index.html')
console.log(JSON.stringify(results, null, 2))
if (results.failures.length) process.exitCode = 1
