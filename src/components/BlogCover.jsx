import { useState } from 'react'
import './BlogCover.css'
import { blogCover } from '../lib/blogCover.js'

export default function BlogCover({ post, className = '', loading = 'lazy' }) {
  const cover = blogCover(post)
  const [failedSource, setFailedSource] = useState(null)
  if (cover && cover.image !== failedSource) return <img
    className={className}
    src={cover.image}
    alt={cover.imageAlt}
    width={1200}
    height={675}
    loading={loading}
    decoding="async"
    onError={() => setFailedSource(cover.image)}
  />
  return <div className="blog-cover-fallback" aria-label={post.title} role="img">
    <span className="blog-cover-fallback__brand"><img src="/futuretech-logo.svg" alt="" />MW FUTURETECH</span>
    <span className="blog-cover-fallback__title">{cover?.title || post.title}</span>
    <span className="blog-cover-fallback__topic">{cover?.topic || post.category}</span>
  </div>
}
