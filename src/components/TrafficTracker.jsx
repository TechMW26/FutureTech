import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export default function TrafficTracker() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (pathname.startsWith('/admin') || navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return
    const timer = setTimeout(() => {
      try {
        let session = sessionStorage.getItem('mwft_traffic_session')
        if (!session) { session = crypto.randomUUID(); sessionStorage.setItem('mwft_traffic_session', session) }
        fetch('/api/traffic', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
          body: JSON.stringify({ id: crypto.randomUUID(), session, path: pathname, referrer: document.referrer }),
        }).catch(() => {})
      } catch { /* Tracking is optional when browser storage is unavailable. */ }
    }, 800)
    return () => clearTimeout(timer)
  }, [pathname])
  return null
}
