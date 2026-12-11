import test from 'node:test'
import assert from 'node:assert/strict'
import { sendJson, handleError, HttpError } from '../server/site-http.js'
function response() { return { headers: {}, setHeader(k,v) { this.headers[k] = v }, end(v) { this.body = v } } }
test('private responses and errors stay no-store; public cache is explicit', () => {
  const privateResponse = response()
  sendJson(privateResponse, 200, { private: true })
  assert.equal(privateResponse.headers['Cache-Control'], 'no-store')
  const publicResponse = response()
  sendJson(publicResponse, 200, { posts: [] }, 'public, max-age=30, s-maxage=60')
  assert.match(publicResponse.headers['Cache-Control'], /s-maxage=60/)
  handleError(publicResponse, new HttpError(503, 'Unavailable'))
  assert.equal(publicResponse.headers['Cache-Control'], 'no-store')
})
