import { useEffect, useMemo, useState } from 'react'
import { siteRequest } from '../lib/siteApi.js'
import './AdminLeads.css'

const statusNames = { new: 'New', 'in-progress': 'In progress', closed: 'Closed' }
const sourceNames = { contact: 'Contact page', summit: 'Tech Summit' }

function initials(name) {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}

function whenShort(iso) {
  const time = new Date(iso).getTime()
  const minutes = Math.round((Date.now() - time) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  const days = Math.round(hours / 24)
  if (days === 1) return 'yesterday'
  if (days < 7) return `${days} days ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function whenFull(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit',
  })
}

function waitingFor(iso) {
  const hours = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000)
  if (hours < 1) return 'less than an hour'
  if (hours < 24) return hours === 1 ? 'an hour' : `${hours} hours`
  const days = Math.floor(hours / 24)
  return days === 1 ? 'a day' : `${days} days`
}

function csvCell(value) {
  let text = value == null ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

function downloadCsv(leads) {
  const header = ['Received', 'Name', 'Source', 'Status', 'Email', 'Phone', 'Company', 'Message']
  const lines = leads.map(lead => [
    new Date(lead.created_at).toLocaleString('en-IN'), lead.name, sourceNames[lead.source] ?? lead.source,
    statusNames[lead.status] ?? lead.status, lead.email, lead.phone, lead.company, lead.message,
  ].map(csvCell).join(','))
  const blob = new Blob(['\uFEFF' + [header.map(csvCell).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `leads ${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

function Overview({ stats }) {
  if (!stats) return <div className="leads-overview leads-overview--loading" aria-hidden="true" />
  const peak = Math.max(1, ...stats.days.map(day => day.leads))
  return (
    <section className="leads-overview" aria-label="Lead summary">
      <div className="leads-overview__main">
        <p className="leads-kicker">Waiting for a reply</p>
        <p className="leads-big">{stats.waiting}</p>
        <p className="leads-note">
          {stats.oldestWaiting
            ? <>The oldest one has been waiting for <strong>{waitingFor(stats.oldestWaiting)}</strong>.</>
            : 'You are all caught up. Nice work.'}
        </p>
      </div>
      <dl className="leads-figures">
        <div><dt>Today</dt><dd>{stats.today}</dd></div>
        <div><dt>Last 7 days</dt><dd>{stats.week}</dd></div>
        <div><dt>In progress</dt><dd>{stats.working}</dd></div>
        <div><dt>All time</dt><dd>{stats.total}</dd></div>
      </dl>
      <figure className="leads-trend">
        <div className="leads-trend__bars">
          {stats.days.map(day => (
            <span
              key={day.day}
              title={`${new Date(day.day + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}: ${day.leads} ${day.leads === 1 ? 'lead' : 'leads'}`}
              style={{ height: `${day.leads ? Math.max(8, (day.leads / peak) * 100) : 3}%` }}
            />
          ))}
        </div>
        <figcaption>Leads per day over the last two weeks</figcaption>
      </figure>
    </section>
  )
}

function LeadDetail({ lead, pending, onStatus, onBack }) {
  const [copied, setCopied] = useState('')
  const phoneDigits = lead.phone ? lead.phone.replace(/[^+\d]/g, '') : ''
  const whatsappDigits = lead.phone ? lead.phone.replace(/\D/g, '') : ''
  const firstName = String(lead.name).trim().split(/\s+/)[0]
  const subject = encodeURIComponent('Your enquiry with MW Futuretech')
  const greeting = encodeURIComponent(`Hi ${firstName},\n\nThank you for reaching out to MW Futuretech.\n\n`)

  async function copy(label, value) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(label)
      setTimeout(() => setCopied(''), 1600)
    } catch {
      setCopied('')
    }
  }

  return (
    <article className="lead-detail" aria-labelledby="lead-detail-name">
      <button type="button" className="lead-detail__back" onClick={onBack}>Back to all leads</button>
      <header className="lead-detail__head">
        <span className="lead-avatar lead-avatar--large" aria-hidden="true">{initials(lead.name)}</span>
        <div>
          <h2 id="lead-detail-name">{lead.name}</h2>
          <p>
            {sourceNames[lead.source] ?? lead.source}, received {whenFull(lead.created_at)}
          </p>
        </div>
      </header>

      <div className="lead-status" role="group" aria-label={`Status for ${lead.name}`}>
        {Object.entries(statusNames).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`lead-status__option lead-status__option--${key}`}
            aria-pressed={lead.status === key}
            disabled={pending || lead.status === key}
            onClick={() => onStatus(lead.id, key)}
          >
            {label}
          </button>
        ))}
      </div>

      <dl className="lead-facts">
        {lead.email && <div>
          <dt>Email</dt>
          <dd><a href={`mailto:${lead.email}`}>{lead.email}</a>
            <button type="button" className="lead-link-button" onClick={() => copy('email', lead.email)}>{copied === 'email' ? 'Copied' : 'Copy'}</button>
          </dd>
        </div>}
        {lead.phone && <div>
          <dt>Phone</dt>
          <dd><a href={`tel:${phoneDigits}`}>{lead.phone}</a>
            <button type="button" className="lead-link-button" onClick={() => copy('phone', lead.phone)}>{copied === 'phone' ? 'Copied' : 'Copy'}</button>
          </dd>
        </div>}
        {lead.company && <div><dt>Company</dt><dd>{lead.company}</dd></div>}
      </dl>

      <section className="lead-message" aria-label="Message">
        <h3>{lead.source === 'summit' ? 'Interested in' : 'What they wrote'}</h3>
        <blockquote>{lead.message}</blockquote>
      </section>

      <div className="lead-actions">
        {lead.email && <a className="lead-action lead-action--main" href={`mailto:${lead.email}?subject=${subject}&body=${greeting}`}>Write back</a>}
        {phoneDigits && <a className="lead-action" href={`tel:${phoneDigits}`}>Call</a>}
        {whatsappDigits.length >= 10 && <a className="lead-action" href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noreferrer">WhatsApp</a>}
      </div>
    </article>
  )
}

export default function AdminLeads({ data, filters, onFilter, onPage, pending, onStatus, onRefresh, refreshKey }) {
  const [stats, setStats] = useState(null)
  const [search, setSearch] = useState(filters.search)
  const [selectedId, setSelectedId] = useState(null)
  const [reading, setReading] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    siteRequest('/api/admin?section=lead-stats', undefined, { signal: controller.signal })
      .then(setStats)
      .catch(() => { if (!controller.signal.aborted) setStats(null) })
    return () => controller.abort()
  }, [refreshKey])

  useEffect(() => {
    if (search === filters.search) return undefined
    const timer = setTimeout(() => onFilter('search', search), 350)
    return () => clearTimeout(timer)
  }, [search, filters.search, onFilter])

  const leads = data.leads
  const selected = useMemo(() => leads.find(lead => lead.id === selectedId) ?? leads[0] ?? null, [leads, selectedId])
  const statusCounts = stats ? { '': stats.total, new: stats.waiting, 'in-progress': stats.working, closed: stats.closed } : {}

  function open(lead) {
    setSelectedId(lead.id)
    setReading(true)
  }

  return (
    <section className="leads" aria-label="Leads">
      <Overview stats={stats} />

      <div className="leads-toolbar">
        <div className="leads-tabs" role="group" aria-label="Filter by status">
          {[['', 'Everything'], ...Object.entries(statusNames)].map(([key, label]) => (
            <button key={key || 'all'} type="button" aria-pressed={filters.status === key} onClick={() => onFilter('status', key)}>
              {label}{statusCounts[key] !== undefined && <span>{statusCounts[key]}</span>}
            </button>
          ))}
        </div>
        <div className="leads-tools">
          <label className="leads-search">
            <span className="leads-hidden">Search leads</span>
            <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by name, email, company or message" />
          </label>
          <label>
            <span className="leads-hidden">Where the lead came from</span>
            <select value={filters.source} onChange={event => onFilter('source', event.target.value)}>
              <option value="">All sources</option>
              <option value="contact">Contact page</option>
              <option value="summit">Tech Summit</option>
            </select>
          </label>
          <button type="button" className="leads-plain" onClick={onRefresh}>Refresh</button>
          <button type="button" className="leads-plain" disabled={!leads.length} onClick={() => downloadCsv(leads)}>Export CSV</button>
        </div>
      </div>

      {!leads.length ? (
        <div className="leads-empty">
          <p className="leads-empty__title">Nothing here yet</p>
          <p>{filters.search || filters.status || filters.source
            ? 'No leads match these filters. Try clearing the search or picking Everything.'
            : 'When someone fills the contact form or the summit form, they will show up here.'}</p>
        </div>
      ) : (
        <div className={`leads-board${reading ? ' is-reading' : ''}`}>
          <ul className="leads-list">
            {leads.map(lead => (
              <li key={lead.id}>
                <button type="button" className="lead-row" aria-current={selected?.id === lead.id ? 'true' : undefined} onClick={() => open(lead)}>
                  <span className="lead-avatar" aria-hidden="true">{initials(lead.name)}</span>
                  <span className="lead-row__text">
                    <span className="lead-row__top">
                      <strong>{lead.name}</strong>
                      <time dateTime={lead.created_at}>{whenShort(lead.created_at)}</time>
                    </span>
                    <span className="lead-row__line">{lead.company || lead.email || lead.phone}</span>
                    <span className="lead-row__preview">{lead.message}</span>
                    <span className="lead-row__tags">
                      <span className={`lead-dot lead-dot--${lead.status}`}>{statusNames[lead.status] ?? lead.status}</span>
                      <span className="lead-tag">{sourceNames[lead.source] ?? lead.source}</span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {selected && <LeadDetail key={selected.id} lead={selected} pending={pending} onStatus={onStatus} onBack={() => setReading(false)} />}
        </div>
      )}

      {(filters.page > 0 || data.more) && (
        <nav className="leads-pages" aria-label="Pages">
          <button type="button" className="leads-plain" disabled={filters.page === 0} onClick={() => onPage(filters.page - 1)}>Newer</button>
          <span>Page {filters.page + 1}</span>
          <button type="button" className="leads-plain" disabled={!data.more} onClick={() => onPage(filters.page + 1)}>Older</button>
        </nav>
      )}
    </section>
  )
}
