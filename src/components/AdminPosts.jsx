import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { siteRequest } from '../lib/siteApi.js'
import { FormSkeleton } from './RouteSkeleton'

const blank = () => ({ title: '', slug: '', summary: '', body: '', image: '', imageAlt: '', category: 'News', status: 'draft' })
export default function AdminPosts() {
  const [posts, setPosts] = useState(null)
  const [editor, setEditor] = useState(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [more, setMore] = useState(false)
  const [nextOffset, setNextOffset] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    siteRequest('/api/admin?section=posts', undefined, { signal: controller.signal }).then(data => {
      setPosts(data.posts); setMore(Boolean(data.more)); setNextOffset(data.nextOffset ?? data.posts.length)
    }).catch(e => { if (!controller.signal.aborted) setMessage(e.message) })
    return () => controller.abort()
  }, [refresh])
  const update = (key, value) => setEditor(old => ({ ...old, [key]: value }))
  const open = post => { setEditor(post); setMessage('') }
  async function loadMore() {
    setLoadingMore(true); setMessage('')
    try {
      const data = await siteRequest('/api/admin?section=posts&offset=' + nextOffset)
      setPosts(old => [...old, ...data.posts.filter(post => !old.some(item => item.id === post.id))])
      setMore(Boolean(data.more)); setNextOffset(data.nextOffset)
    } catch (error) { setMessage(error.message) } finally { setLoadingMore(false) }
  }
  async function save(event) {
    event.preventDefault(); setPending(true); setMessage('')
    try {
      const { post } = await siteRequest('/api/admin', { action: 'save-post', id: editor.id, version: editor.version, post: editor })
      setEditor(post); setRefresh(n => n + 1)
      setMessage(post.status === 'published' ? 'Published. Your story is now available on News & Events.' : 'Saved. This story is hidden from the public website.')
    } catch (e) { setMessage(e.message) } finally { setPending(false) }
  }
  return <section aria-label="Blog publishing"><div className="admin-page__header"><div><h2>Stories &amp; events</h2><p>Create a draft, preview it, then publish. Archived posts can be restored.</p></div><button className="site-button" disabled={pending || loadingMore} onClick={() => open(blank())}>New post</button></div>
    <p role="status">{message}</p>
    {!posts && !message && <FormSkeleton label="Loading posts…" />}
    {editor && <form className="site-form admin-panel" onSubmit={save}><fieldset disabled={pending || loadingMore}>
      <h3>{editor.id ? 'Edit post' : 'New draft'}</h3>
      <label>Title<input value={editor.title} maxLength={160} required onChange={e => update('title', e.target.value)} /></label>
      <label>URL slug<input value={editor.slug} maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="a-new-chapter" required onChange={e => update('slug', e.target.value)} /></label>
      <div className="admin-content__grid"><label>Category<select value={editor.category} onChange={e => update('category', e.target.value)}><option>News</option><option>Events</option></select></label><label>Publication status<select value={editor.status} onChange={e => update('status', e.target.value)}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label></div>
      <label>Summary<textarea rows={3} maxLength={500} required value={editor.summary} onChange={e => update('summary', e.target.value)} /></label>
      <label>Article text<textarea rows={12} maxLength={60000} required value={editor.body} onChange={e => update('body', e.target.value)} /></label><p className="site-form__note">Long-form articles should contain at least 2,200 substantive words (approximately ten minutes at 220 words per minute). Separate paragraphs with a blank line. Plain text is rendered safely; HTML is not executed.</p>
      <div className="admin-content__grid"><p className="site-form__note">The current journal articles have themed default covers. Set a different image URL to replace one.</p><label>Cover image path or HTTPS URL<input maxLength={500} value={editor.image} onChange={e => update('image', e.target.value)} placeholder="/images/your-image.jpg" /></label><label>Image description<input maxLength={200} required={Boolean(editor.image)} value={editor.imageAlt} onChange={e => update('imageAlt', e.target.value)} /></label></div>
      <details className="admin-preview"><summary>Preview story</summary><h2>{editor.title || 'Your title'}</h2><p>{editor.summary}</p>{editor.image && <img className="article-cover" src={editor.image} alt={editor.imageAlt} />}{editor.body.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</details>
      <div className="site-page__actions"><button className="site-button" type="submit">{pending ? 'Saving…' : editor.status === 'published' ? 'Save and publish' : 'Save post'}</button><button className="site-button site-button--quiet" type="button" onClick={() => setEditor(null)}>Close editor</button>{editor.status === 'published' && editor.id && <Link className="site-button site-button--quiet" to={`/news-events/${editor.slug}`} target="_blank">View published story</Link>}</div>
    </fieldset></form>}
    {posts?.length === 0 && <p>No posts yet. Create your first story above.</p>}
    <ul className="admin-leads">{posts?.map(post => <li key={post.id}><div className="admin-page__header"><div><h3>{post.title}</h3><p>{post.category} · {post.status} · {new Date(post.updatedAt).toLocaleDateString('en-IN')}</p></div><button className="site-button site-button--quiet" disabled={pending || loadingMore} onClick={() => open(post)}>Edit {post.title}</button></div><p>{post.summary}</p></li>)}</ul>
    {more && <button className="site-button site-button--quiet" disabled={pending || loadingMore} onClick={loadMore}>{loadingMore ? 'Loading older posts…' : 'Load older posts'}</button>}
  </section>
}
