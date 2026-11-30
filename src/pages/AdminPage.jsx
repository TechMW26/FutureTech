import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { portraitNames } from '../data/siteSettings.js'
import { projects } from '../data/workProjects.js'
import { siteRequest } from '../lib/siteApi.js'
import AdminFaq from '../components/AdminFaq'
import AdminLeads from '../components/AdminLeads'
import AdminPosts from '../components/AdminPosts'
import AdminTraffic from '../components/AdminTraffic'
import './SitePages.css'
import './AdminPage.css'
import { FormSkeleton } from '../components/RouteSkeleton'

const contentFields = {
  email: 'Contact email', phone: 'Call number', whatsapp: 'WhatsApp number',
  linkedin: 'LinkedIn profile URL', instagram: 'Instagram profile URL',
  officeAddress: 'Bengaluru address', bannerText: 'Banner text', summitIntro: 'Summit introduction',
}

function ContentEditor({ initial, save, pending }) {
  const [settings, setSettings] = useState(initial)
  const update = (key, value) => setSettings(previous => ({ ...previous, [key]: value }))

  return (
    <form className="site-form admin-content" onSubmit={event => { event.preventDefault(); save(settings) }}>
      <fieldset disabled={pending}>
        <div className="admin-content__grid">
          {Object.entries(contentFields).map(([key, label]) => <label key={key}>{label}
            {['officeAddress', 'summitIntro'].includes(key)
              ? <textarea rows={3} value={settings[key]} onChange={event => update(key, event.target.value)} />
              : <input value={settings[key]} onChange={event => update(key, event.target.value)} />}
          </label>)}
        </div>
        <label className="admin-checkbox"><input type="checkbox" checked={settings.faqAiEnabled} onChange={event => update('faqAiEnabled', event.target.checked)} /> Enable Gemini for limited custom FAQ questions</label>
        <label className="admin-checkbox">
          <input type="checkbox" checked={settings.bannerEnabled} onChange={event => update('bannerEnabled', event.target.checked)} /> Show summit banner until the event ends
        </label>
        <fieldset className="admin-product-options">
          <legend>Summit products</legend>
          {projects.map(({ id, title }) => <label className="admin-checkbox" key={id}>
            <input type="checkbox" checked={settings.stallProducts.includes(id)} onChange={event => {
              update('stallProducts', event.target.checked ? [...settings.stallProducts, id] : settings.stallProducts.filter(item => item !== id))
            }} /> {title}
          </label>)}
        </fieldset>
        <details>
          <summary>Director and team photos</summary>
          <p>Set an image path already published under /team, /directors or /images/about. Clear a field to use the existing photo.</p>
          <div className="admin-content__grid">
            {portraitNames.map(name => <label key={name}>{name}
              <input value={settings.photos[name] ?? ''} onChange={event => {
                const updated = { ...settings.photos, [name]: event.target.value }
                if (!updated[name]) delete updated[name]
                update('photos', updated)
              }} />
            </label>)}
          </div>
        </details>
        <button className="site-button" type="submit">{pending ? 'Saving…' : 'Save website settings'}</button>
      </fieldset>
    </form>
  )
}

export default function AdminPage() {
  const [phase, setPhase] = useState('loading')
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('inbox')
  const [filters, setFilters] = useState({ source: '', status: '', search: '', page: 0 })
  const [refresh, setRefresh] = useState(0)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => { document.title = 'Website admin | MW Futuretech' }, [])

  useEffect(() => {
    const controller = new AbortController()
    const query = new URLSearchParams(filters)
    siteRequest(`/api/admin?${query}`, undefined, { signal: controller.signal }).then(result => {
      setData(result)
      setPhase('ready')
    }).catch(error => {
      if (controller.signal.aborted) return
      setData(null)
      setPhase(error.status === 401 ? 'sign-in' : 'unavailable')
      if (error.status !== 401) setMessage(error.message)
    })
    return () => controller.abort()
  }, [filters, refresh])

  async function action(payload, success) {
    setPending(true)
    setMessage('')
    try {
      const result = await siteRequest('/api/admin', payload)
      if (payload.action === 'logout') {
        setData(null)
        setPhase('sign-in')
      } else if (payload.action === 'login') {
        setPhase('loading')
      }
      if (result.settings) setData(previous => ({ ...previous, settings: result.settings }))
      if (payload.action !== 'settings') setRefresh(value => value + 1)
      if (success) setMessage(success)
    } catch (error) {
      if (error.status === 401 && payload.action !== 'login') {
        setData(null)
        setPhase('sign-in')
      }
      setMessage(error.message)
    } finally {
      setPending(false)
    }
  }

  const filter = useCallback((key, value) => setFilters(previous => ({ ...previous, page: 0, [key]: value })), [])

  return (
    <div className="site-page admin-page">
      <div className="admin-page__header">
        <div><Link to="/">MW Futuretech</Link><h1>Website admin</h1></div>
        {phase === 'ready' && <button type="button" className="site-button site-button--quiet" disabled={pending} onClick={() => action({ action: 'logout' })}>Sign out</button>}
      </div>
      {phase === 'loading' && <FormSkeleton label="Loading admin…" />}
      <p role="status">{message}</p>
      {phase === 'sign-in' && <form className="site-form admin-login" onSubmit={event => {
        event.preventDefault()
        const password = new FormData(event.currentTarget).get('password')
        action({ action: 'login', password })
      }}>
        <fieldset disabled={pending}>
          <label>Admin password<input name="password" type="password" autoComplete="current-password" maxLength={256} required /></label>
          <button className="site-button" type="submit">{pending ? 'Signing in…' : 'Sign in'}</button>
        </fieldset>
      </form>}

      {phase === 'ready' && data && <>
        <nav className="admin-tabs" aria-label="Admin sections">
          <button type="button" aria-pressed={tab === 'inbox'} onClick={() => setTab('inbox')}>Leads</button>
          <button type="button" aria-pressed={tab === 'posts'} onClick={() => setTab('posts')}>Blog posts</button>
          <button type="button" aria-pressed={tab === 'traffic'} onClick={() => setTab('traffic')}>Traffic & geography</button>
          <button type="button" aria-pressed={tab === 'faq'} onClick={() => setTab('faq')}>FAQ usage</button>
          <button type="button" aria-pressed={tab === 'content'} onClick={() => setTab('content')}>Website settings</button>
        </nav>
        {tab === 'faq' ? <AdminFaq /> : tab === 'posts' ? <AdminPosts /> : tab === 'traffic' ? <AdminTraffic /> : tab === 'content'
          ? <ContentEditor initial={data.settings} pending={pending} save={settings => action({ action: 'settings', settings }, 'Website settings saved.')} />
          : <AdminLeads
            data={data}
            filters={filters}
            onFilter={filter}
            onPage={page => setFilters(value => ({ ...value, page }))}
            pending={pending}
            onStatus={(id, status) => action({ action: 'status', id, status }, 'Status updated.')}
            onRefresh={() => setRefresh(value => value + 1)}
            refreshKey={refresh}
          />}
      </>}
    </div>
  )
}
