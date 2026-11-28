import { useEffect, useState } from 'react'
import { siteRequest } from '../lib/siteApi.js'
import { FormSkeleton } from './RouteSkeleton'

function ReportTable({ title, rows, label }) {
  return <section className="admin-panel"><h3>{title}</h3>{rows.length ? <table><thead><tr><th>{label}</th><th>Views</th></tr></thead><tbody>{rows.map((row, i) => <tr key={i}><td>{row[label.toLowerCase()] || 'Direct / unknown'}</td><td>{row.views}</td></tr>)}</tbody></table> : <p>No visits recorded yet.</p>}</section>
}

export default function AdminTraffic() {
  const [days, setDays] = useState(30)
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    siteRequest(`/api/admin?section=traffic&days=${days}`, undefined, { signal: controller.signal }).then(data => { setReport(data); setError('') }).catch(e => { if (!controller.signal.aborted) setError(e.message) })
    return () => controller.abort()
  }, [days, refresh])
  const current = report?.days === days ? report : null
  const max = Math.max(1, ...(current?.daily.map(d => d.views) ?? []))
  return <section aria-label="Traffic analytics">
    <div className="site-form admin-filters"><label>Reporting period<select value={days} onChange={e => setDays(Number(e.target.value))}>{[7, 30, 90].map(d => <option key={d} value={d}>Last {d} days</option>)}</select></label><button className="site-button site-button--quiet" onClick={() => setRefresh(n => n + 1)}>Refresh traffic</button></div>
    {error && <p role="alert">{error}</p>}
    {!current && !error && <FormSkeleton label="Loading traffic…" />}
    {current && <>
      <div className="admin-metrics">{[['Page views', current.totals.views], ['Browsing sessions', current.totals.sessions], ['Countries', current.totals.countries]].map(([label, value]) => <div key={label}><strong>{Number(value).toLocaleString()}</strong><span>{label}</span></div>)}</div>
      <section className="admin-panel"><h2>Visitors around the world</h2><p>Approximate IP-based locations. Unknown locations remain in the table.</p>
        <div className="admin-world-map"><img src="/images/world-land.svg" alt="World map" />
          <svg viewBox="0 0 800 400" role="img" aria-label="Page views by approximate city location">{current.geography.filter(g => g.latitude !== null && g.longitude !== null).map((g, i) => <circle key={i} cx={(Number(g.longitude) + 180) * 800 / 360} cy={(90 - Number(g.latitude)) * 400 / 180} r={Math.min(12, 3 + Math.sqrt(Number(g.views)))} fill="#1667b3" fillOpacity=".65" stroke="white"><title>{g.city || g.country}: {g.views} page views</title></circle>)}</svg>
        </div>
        {!current.totals.views && <p>Traffic will appear after the first public page visit. Historical traffic cannot be reconstructed.</p>}
        <div className="admin-table-wrap"><table><thead><tr><th>Country</th><th>Region</th><th>City</th><th>Views</th><th>Sessions</th></tr></thead><tbody>{current.geography.map((g, i) => <tr key={i}><td>{g.country}</td><td>{g.region || 'Unknown'}</td><td>{g.city || 'Unknown'}</td><td>{g.views}</td><td>{g.sessions}</td></tr>)}</tbody></table></div>
      </section>
      <section className="admin-panel"><h3>Daily page views (UTC)</h3><div className="admin-traffic-bars">{Array.from({ length: days }, (_, i) => { const day = new Date(new Date(current.since + 'T00:00:00Z').getTime() + i * 86400000).toISOString().slice(0, 10); const views = current.daily.find(d => d.day === day)?.views ?? 0; return <div key={day} title={`${day}: ${views} views`} style={{ height: `${Math.max(1, views / max * 100)}%` }} /> })}</div><p>{current.since} to {current.until}</p><details><summary>Daily figures</summary><table><thead><tr><th>Date</th><th>Views</th><th>Sessions</th></tr></thead><tbody>{current.daily.map(d => <tr key={d.day}><td>{d.day}</td><td>{d.views}</td><td>{d.sessions}</td></tr>)}</tbody></table></details></section>
      <div className="admin-content__grid"><ReportTable title="Top pages" rows={current.pages} label="Path" /><ReportTable title="Referring sites" rows={current.referrers} label="Referrer" /><ReportTable title="Devices" rows={current.devices} label="Device" /></div>
      <p className="site-form__note">Sessions are browser-tab sessions, not identified people. Tracking starts with this release, excludes admin pages and known bots, respects Do Not Track and Global Privacy Control, and retains 90 days. Totals are refreshed on demand.</p>
    </>}
  </section>
}
