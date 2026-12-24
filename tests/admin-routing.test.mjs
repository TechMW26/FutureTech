import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {requireSameOrigin} from '../server/site-http.js'
test('canonical management routes share the configured backend without matching backend or previews',async()=>{
 const config=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url)))
 const routes=config.rewrites.filter(r=>r.destination.startsWith('https://mwfuturetech.vercel.app/api/'))
 assert.equal(routes.length,8)
 for(const host of ['www.mwfuturetech.com','mwfuturetech.com'])for(const path of ['admin','enquiries','traffic','site-settings']){
  assert.ok(routes.some(r=>r.source==='/api/'+path&&r.has[0].type==='host'&&r.has[0].value===host&&r.destination==='https://mwfuturetech.vercel.app/api/'+path))
 }
 assert.ok(routes.every(r=>r.has[0].value!=='mwfuturetech.vercel.app'))
})
test('configured backend accepts official frontend origins but rejects external origins and untrusted hosts',()=>{
 const saved=process.env.VERCEL;process.env.VERCEL='1'
 try{
  for(const origin of ['https://www.mwfuturetech.com','https://mwfuturetech.com'])assert.doesNotThrow(()=>requireSameOrigin({headers:{host:'mwfuturetech.vercel.app',origin}}))
  for(const origin of ['https://evil.example','https://mwfuturetech.com.evil.example','http://www.mwfuturetech.com'])assert.throws(()=>requireSameOrigin({headers:{host:'mwfuturetech.vercel.app',origin}}),e=>e.status===403)
  assert.throws(()=>requireSameOrigin({headers:{host:'untrusted.example',origin:'https://www.mwfuturetech.com','x-forwarded-host':'www.mwfuturetech.com'}}),e=>e.status===403)
 }finally{if(saved===undefined)delete process.env.VERCEL;else process.env.VERCEL=saved}
})
