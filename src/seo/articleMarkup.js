export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])
// Deliberately small Markdown subset. Raw HTML and unsafe URL schemes never execute.
export function articleMarkup(body = '') {
  const inline = text => {
    const pattern = /\[([^\]\n]+)\]\(([^)\s]+)\)/g
    let output = '', offset = 0
    for (const match of text.matchAll(pattern)) {
      output += escapeHtml(text.slice(offset, match.index))
      const [raw, label, url] = match
      output += /^(https:\/\/|\/(?!\/))/.test(url) ? `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>` : escapeHtml(label)
      offset = match.index + raw.length
    }
    return output + escapeHtml(text.slice(offset))
  }
  return body.split(/\n\s*\n/).filter(Boolean).map(block => {
    if (/^## /.test(block)) return `<h2>${inline(block.slice(3))}</h2>`
    if (/^### /.test(block)) return `<h3>${inline(block.slice(4))}</h3>`
    if (block.split('\n').every(line => line.startsWith('- '))) return `<ul>${block.split('\n').map(line => `<li>${inline(line.slice(2))}</li>`).join('')}</ul>`
    return `<p>${inline(block).replace(/\n/g, '<br />')}</p>`
  }).join('\n')
}
