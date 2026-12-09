import { readFile } from 'node:fs/promises'
import { indexablePaths, SITE_URL } from '../src/seo/metadata.js'
const config = JSON.parse(await readFile('content/indexnow.json', 'utf8'))
const keyResponse = await fetch(config.keyLocation, { signal: AbortSignal.timeout(10000) })
if (!keyResponse.ok || (await keyResponse.text()).trim() !== config.key) throw new Error('Public IndexNow key is not verified; deploy it first.')
const paths = process.argv.slice(2)
const urlList = (paths.length ? paths : indexablePaths).map(path => {
  const url = new URL(path, SITE_URL)
  if (url.origin !== SITE_URL || !url.pathname.startsWith('/') || url.pathname.startsWith('/admin')) throw new Error('Only public canonical site URLs may be submitted.')
  return url.href
})
const response = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...config, urlList }), signal: AbortSignal.timeout(15000) })
console.log(JSON.stringify({ status: response.status, submitted: urlList.length, accepted: [200, 202].includes(response.status), indexed: 'Not established by this response' }))
if (![200, 202].includes(response.status)) process.exitCode = 1
