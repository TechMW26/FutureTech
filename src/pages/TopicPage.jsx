import { Link, useParams } from 'react-router-dom'
import { searchTopics } from '../data/searchTopics.js'
import { projects } from '../data/workProjects.js'
import NotFoundPage from './NotFoundPage'
import './SitePages.css'
export default function TopicPage() {
  const { topicSlug } = useParams()
  const topic = searchTopics.find(item => item.slug === topicSlug)
  if (!topic) return <NotFoundPage />
  return <article className="site-page">
    <p className="site-page__eyebrow">MW Futuretech · Services</p><h1>{topic.title}</h1>
    <p>{topic.intro}</p>
    <div className="site-page__prose">{topic.sections.map(([title, body]) => <section key={title}><h2>{title}</h2><p>{body}</p></section>)}
      <h2>What to prepare for a first conversation</h2><ul>{topic.checklist.map(item => <li key={item}>{item}</li>)}</ul>
      <h2>Explore the related work</h2>{projects.filter(item => topic.projects.includes(item.id)).map(item => <p key={item.id}><Link to={item.path}>{item.title}</Link> — {item.overview}</p>)}
      <p>These examples describe our published portfolio. A project scope, implementation and availability should be agreed directly with our team.</p>
    </div>
    <div className="site-page__actions"><Link className="site-button" to="/contact">Talk through your project</Link><Link className="site-button site-button--quiet" to="/insights">Read our engineering notes</Link></div>
  </article>
}
