export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])
const markdownLinks = /\[([^\]\n]+)\]\(([^)\s]+)\)/g
const plainText = text => text.replace(markdownLinks, '$1')

export const articleWordCount = (body = '') => plainText(body).match(/[\p{Letter}\p{Number}]+/gu)?.length ?? 0

// Deliberately small Markdown subset. Raw HTML and unsafe URL schemes never execute.
export function articleMarkup(body = '') {
  return renderBlocks(body)
}

export function articleContent(body = '') {
  const sections = []
  const ids = new Set()
  const html = renderBlocks(body, (tag, heading, content) => {
    const label = plainText(heading).trim()
    const base = 'section-' + (label.toLowerCase().normalize('NFKD').replace(/\p{Mark}/gu, '')
      .replace(/[^\p{Letter}\p{Number}]+/gu, '-').replace(/^-|-$/g, '') || 'heading')
    let id = base
    for (let suffix = 2; ids.has(id); suffix++) id = `${base}-${suffix}`
    ids.add(id)
    sections.push({ id, label })
    return `<${tag} id="${id}">${content}</${tag}>`
  })
  const words = articleWordCount(body)
  return { html, sections, minutes: Math.max(1, Math.ceil(words / 220)) }
}

function renderBlocks(body, heading = (tag, _text, content) => `<${tag}>${content}</${tag}>`) {
  const inline = text => {
    let output = '', offset = 0
    for (const match of text.matchAll(markdownLinks)) {
      output += escapeHtml(text.slice(offset, match.index))
      const [raw, label, url] = match
      output += /^(https:\/\/|\/(?!\/))/.test(url) ? `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>` : escapeHtml(label)
      offset = match.index + raw.length
    }
    return output + escapeHtml(text.slice(offset))
  }
  return body.split(/\n\s*\n/).filter(Boolean).map(block => {
    if (/^## /.test(block)) return heading('h2', block.slice(3), inline(block.slice(3)))
    if (/^### /.test(block)) return heading('h3', block.slice(4), inline(block.slice(4)))
    if (block.split('\n').every(line => /^>\s/.test(line))) return `<blockquote><p>${inline(block.replace(/^>\s/gm, ''))}</p></blockquote>`
    if (block.split('\n').every(line => line.startsWith('- '))) return `<ul>${block.split('\n').map(line => `<li>${inline(line.slice(2))}</li>`).join('')}</ul>`
    return `<p>${inline(block).replace(/\n/g, '<br />')}</p>`
  }).join('\n')
}
