import { useEffect, useState } from 'react'
import { siteRequest } from '../lib/siteApi.js'
import { FormSkeleton } from './RouteSkeleton'

export default function AdminFaq() {
  const [data, setData] = useState(null)
  const [message, setMessage] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [pending, setPending] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    siteRequest('/api/admin?section=faq', undefined, { signal: controller.signal }).then(setData).catch(e => { if (!controller.signal.aborted) setMessage(e.message) })
    return () => controller.abort()
  }, [refresh])
  async function retry() {
    setPending(true)
    try { await siteRequest('/api/admin', { action: 'faq-reset' }); setRefresh(n => n + 1); setMessage('Provider cooldown cleared. Daily and visitor limits are unchanged.') }
    catch (e) { setMessage(e.message) } finally { setPending(false) }
  }
  return <section className="admin-panel"><h2>FAQ cost controls</h2><p>Preset answers never call AI. Only relevant, manually typed custom questions can use Gemini.</p>
    <p role="status">{message}</p>{!data && !message && <FormSkeleton label="Loading FAQ usage…" />}
    {data && <><div className="admin-metrics"><div><strong>{data.enabled && data.keyConfigured ? 'On' : 'Off'}</strong><span>Custom AI answers</span></div><div><strong>{Math.min(data.dailyRequests, data.dailyLimit)} / {data.dailyLimit}</strong><span>Reserved requests today (UTC)</span></div><div><strong>{data.keyConfigured ? 'Set' : 'Missing'}</strong><span>Server-only Gemini key</span></div></div>
      <p>Limits: 3 custom requests per visitor session each day, 10 per IP each day, 2 site-wide per minute and 30 site-wide per UTC day. Identical answers cache for 24 hours. No paid-provider fallback or automatic retries.</p>
      <p>Pause custom AI in Website settings. The server environment flag must also be enabled. Keep the Google project on Free tier without billing.</p>
      {data.cooldownUntil && <p role="alert">Gemini is paused until {new Date(data.cooldownUntil * 1000).toLocaleString('en-IN')}. Last provider HTTP status: {data.providerStatus}. Website answers remain available.</p>}
      <div className="site-page__actions"><button className="site-button site-button--quiet" onClick={() => setRefresh(n => n + 1)}>Refresh FAQ usage</button>{data.cooldownUntil && <button className="site-button" disabled={pending} onClick={retry}>Clear cooldown after fixing configuration</button>}</div>
    </>}
  </section>
}
