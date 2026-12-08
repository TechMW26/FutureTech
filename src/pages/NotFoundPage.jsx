import { Link } from 'react-router-dom'
import './SitePages.css'
export default function NotFoundPage() {
  return <section className="site-page"><p className="site-page__eyebrow">404</p><h1>That page isn’t here.</h1><p>Explore our products, read our latest notes or get in touch.</p><div className="site-page__actions"><Link className="site-button" to="/">Go home</Link><Link className="site-button site-button--quiet" to="/work">Explore our work</Link></div></section>
}
