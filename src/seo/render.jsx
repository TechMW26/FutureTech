import { renderToPipeableStream } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { Writable } from 'node:stream'
import App from '../App.jsx'
export function render(url, initialData = {}) {
  return new Promise((resolve, reject) => {
    let html = ''
    const target = new Writable({ write(chunk, encoding, done) { html += chunk.toString(); done() } })
    const stream = renderToPipeableStream(<StaticRouter location={url}><App initialSettings={initialData.settings} initialPosts={initialData.posts} /></StaticRouter>, {
      onAllReady() { stream.pipe(target) }, onError(error) { reject(error) },
    })
    target.on('finish', () => resolve(html))
    setTimeout(() => { stream.abort(); reject(new Error('SSR timeout')) }, 15000).unref()
  })
}
