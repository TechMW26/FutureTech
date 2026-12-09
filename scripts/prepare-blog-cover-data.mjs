import { readFile, writeFile } from 'node:fs/promises'
const manifest = JSON.parse(await readFile('content/blog-cover-prompts.json', 'utf8'))
const covers = Object.fromEntries(manifest.images.map(({ slug, image, imageAlt, title, topic }) => [slug, { image, imageAlt, title, topic }]))
await writeFile('src/data/blogCovers.json', JSON.stringify(covers, null, 2) + '\n')
