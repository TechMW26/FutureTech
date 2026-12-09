import covers from '../data/blogCovers.json' with { type: 'json' }

export function blogCover(post) {
  if (!post) return null
  const curated = covers[post.slug]
  if (post.image) return { image: post.image, imageAlt: post.imageAlt || post.title, title: curated?.title || post.title, topic: curated?.topic || post.category }
  return curated ?? null
}
